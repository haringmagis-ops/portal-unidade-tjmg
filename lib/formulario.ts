import "server-only";
import { config } from "./config";
import { chamar } from "./despachos";

/**
 * Ponte com o Google Form "Urgentes". O portal lê a estrutura do formulário
 * (perguntas, opções e códigos internos) e envia as respostas para ele, então a
 * planilha "Controle de Assinaturas" e o aviso por e-mail continuam iguais.
 */

export type Pergunta = {
  titulo: string;
  entrada: number;
  opcoes: string[];
  outro: boolean;
  obrigatoria: boolean;
};

export type Estrutura = {
  nome?: Pergunta;
  sistema?: Pergunta;
  processo?: Pergunta;
  ato?: Pergunta;
  urgencia?: Pergunta;
  obs?: Pergunta;
};

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

function chaveDe(titulo: string): keyof Estrutura | null {
  const t = norm(titulo);
  if (t.includes("nome")) return "nome";
  if (t.includes("sistema")) return "sistema";
  if (t.includes("processo")) return "processo";
  if (t.includes("ato")) return "ato";
  if (t.includes("urgencia")) return "urgencia";
  if (t.includes("observa")) return "obs";
  return null;
}

export type Item = Pergunta & { tipo: number; ajuda: string };

/**
 * Lê as perguntas de um Google Form publicado (endereço .../forms/d/e/ID/viewform).
 * Tipos do Google: 0 resposta curta, 1 parágrafo, 2 múltipla escolha, 3 lista, 4 caixas de seleção, 5 escala.
 * Fica em cache por 10 minutos.
 */
export async function lerItens(viewformUrl: string): Promise<Item[] | null> {
  try {
    const url = viewformUrl.replace(/\/viewform.*$/, "") + "/viewform";
    const res = await fetch(url, { next: { revalidate: 600 } });
    if (!res.ok) return null;
    const html = await res.text();
    const m = html.match(/FB_PUBLIC_LOAD_DATA_\s*=\s*([\s\S]*?);\s*<\/script>/);
    if (!m) return null;
    const dados = JSON.parse(m[1]);
    const itens: any[] = dados?.[1]?.[1] || [];
    const lista: Item[] = [];
    for (const it of itens) {
      const campo = it?.[4]?.[0];
      if (!campo) continue;
      const brutas: any[] = campo[1] || [];
      lista.push({
        titulo: String(it?.[1] || ""),
        ajuda: String(it?.[2] || ""),
        tipo: Number(it?.[3]),
        entrada: Number(campo[0]),
        opcoes: brutas.filter((o) => o?.[0]).map((o) => String(o[0])),
        outro: brutas.some((o) => o?.[4] === 1),
        obrigatoria: campo[2] === 1,
      });
    }
    return lista;
  } catch {
    return null;
  }
}

/** Envia respostas (entry.N → valor ou lista de valores) ao Google Form. */
export async function postarFormulario(viewformUrl: string, corpo: URLSearchParams): Promise<boolean> {
  try {
    const url = viewformUrl.replace(/\/viewform.*$/, "") + "/formResponse";
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: corpo.toString(),
      cache: "no-store",
    });
    return res.ok;
  } catch {
    return false;
  }
}

/** Lê o formulário de pedidos de assinatura. */
export async function lerFormulario(): Promise<Estrutura | null> {
  const itens = await lerItens(config.formUrl);
  if (!itens) return null;
  const est: Estrutura = {};
  for (const it of itens) {
    const chave = chaveDe(it.titulo);
    if (chave && !est[chave]) est[chave] = it;
  }
  return est.nome && est.processo && est.urgencia ? est : null;
}

export type Pedido = {
  nome: string;
  sistema: string;
  sistemaOutro?: string;
  processo: string;
  ato: string;
  atoOutro?: string;
  urgencia: string;
  obs?: string;
};

/** Envia o pedido ao Google Form. Devolve true se o Google aceitou. */
export async function enviarAoFormulario(est: Estrutura, p: Pedido): Promise<boolean> {
  const corpo = new URLSearchParams();
  const pôr = (q: Pergunta | undefined, valor?: string, outro?: string) => {
    if (!q || !valor) return;
    if (valor === "__outro__") {
      corpo.append(`entry.${q.entrada}`, "__other_option__");
      corpo.append(`entry.${q.entrada}.other_option_response`, outro || "");
    } else {
      corpo.append(`entry.${q.entrada}`, valor);
    }
  };
  pôr(est.nome, p.nome);
  pôr(est.sistema, p.sistema, p.sistemaOutro);
  pôr(est.processo, p.processo);
  pôr(est.ato, p.ato, p.atoOutro);
  pôr(est.urgencia, p.urgencia);
  pôr(est.obs, p.obs);
  return postarFormulario(config.formUrl, corpo);
}

/** Rótulo final de uma opção com "Outro". */
const rot = (v: string, outro?: string) => (v === "__outro__" ? outro || "" : v);

/**
 * Põe o pedido na fila do juiz. Com formulário do Google configurado (FORM_URL), envia ao formulário;
 * sem ele, grava direto na aba "Pendentes" da planilha pelo Apps Script, que avisa o juiz nas urgências.
 * Devolve null se deu certo, ou a mensagem de erro.
 */
export async function entrarNaFila(p: Pedido & { email?: string }): Promise<string | null> {
  if (config.formUrl) {
    const est = await lerFormulario();
    if (!est) return "Não foi possível falar com o formulário de assinaturas agora. Tente de novo em instantes.";
    return (await enviarAoFormulario(est, p)) ? null : "O formulário de assinaturas não aceitou o pedido. Tente de novo.";
  }
  const r = await chamar<{ ok?: boolean; erro?: string }>({
    acao: "pedido",
    nome: p.nome,
    sistema: rot(p.sistema, p.sistemaOutro),
    processo: p.processo,
    ato: rot(p.ato, p.atoOutro),
    urgencia: p.urgencia,
    obs: p.obs || "",
    email: p.email || "",
  });
  return r?.ok ? null : r?.erro || "Não foi possível registrar o pedido agora. Tente de novo em instantes.";
}
