import "server-only";
import { config, demoMode, googleConfigured } from "./config";
import { readSheet } from "./google";
import { chamar } from "./despachos";
import { addDays, ymd } from "./datas";

/**
 * Providências que o juiz pede a um colaborador (de um despacho, de uma audiência...).
 * Ficam na aba "Providências" da planilha do mural; quem grava é o Apps Script,
 * que também avisa o colaborador por e-mail.
 */

export const ORIGENS = ["Despacho com advogado", "Audiência", "Análise de processo", "Outro"] as const;

export const SITUACOES_PROV = {
  pendente: "Pendente",
  andamento: "Em andamento",
  cumprida: "Cumprida – aguardando conferência",
  ajuste: "Reaberta para ajuste",
  finalizada: "Finalizada",
  cancelada: "Cancelada",
} as const;
export type SituacaoProv = keyof typeof SITUACOES_PROV;

export type Providencia = {
  id: string;
  em: string; // dd/mm/aaaa hh:mm
  por: string;
  para: string;
  processo: string;
  origem: string;
  descricao: string;
  prazo: string; // aaaa-mm-dd ou ""
  urgente: boolean;
  situacao: SituacaoProv;
  resposta: string;
  alteradoPor: string;
  alteradoEm: string;
  historico: Movimento[];
};

export type Movimento = { em: string; por: string; situacao: SituacaoProv | "editada"; nota: string };

const memoria: Providencia[] = [];
let semeado = false;
function exemplo() {
  if (!semeado) {
    semeado = true;
    const h = ymd();
    const base = { por: "Juiz(a) da unidade", resposta: "", alteradoPor: "", alteradoEm: "", historico: [] as Movimento[] };
    memoria.push(
      { ...base, id: "p1", em: "05/12/2026 14:20", para: "Chefe de Secretaria (exemplo)", processo: "5000123-45.2026.8.13.0000", origem: "Despacho com advogado", descricao: "Certificar se houve resposta do ofício ao INSS e, se não houve, reiterar com prazo de 10 dias.", prazo: addDays(h, 2), urgente: true, situacao: "pendente" },
      { ...base, id: "p2", em: "05/12/2026 16:05", para: "Servidora A (exemplo)", processo: "0002211-11.2026.8.13.0000", origem: "Audiência", descricao: "Expedir carta precatória para oitiva da testemunha que mora em Belo Horizonte.", prazo: "", urgente: false, situacao: "andamento", alteradoPor: "Servidora A (exemplo)", alteradoEm: "06/12/2026 09:10",
        historico: [{ em: "06/12/2026 09:10", por: "Servidora A (exemplo)", situacao: "andamento", nota: "" }] },
      { ...base, id: "p3", em: "04/12/2026 15:40", para: "Chefe de Secretaria (exemplo)", processo: "5000999-10.2026.8.13.0000", origem: "Audiência", descricao: "Intimar a parte autora para juntar o laudo médico atualizado.", prazo: "", urgente: false,
        situacao: "cumprida", resposta: "Intimação expedida pelo DJe em 05/12.", alteradoPor: "Chefe de Secretaria (exemplo)", alteradoEm: "05/12/2026 11:02",
        historico: [
          { em: "05/12/2026 08:30", por: "Chefe de Secretaria (exemplo)", situacao: "cumprida", nota: "Intimação expedida." },
          { em: "05/12/2026 09:15", por: "Juiz(a) da unidade", situacao: "ajuste", nota: "Faltou fixar o prazo de 15 dias na intimação." },
          { em: "05/12/2026 11:02", por: "Chefe de Secretaria (exemplo)", situacao: "cumprida", nota: "Intimação expedida pelo DJe em 05/12." },
        ] },
    );
  }
  return memoria;
}

export async function getProvidencias(): Promise<Providencia[]> {
  if (demoMode || !googleConfigured || !config.sheetMuralId) return [...exemplo()];
  let rows: string[][] = [];
  let hist: string[][] = [];
  try {
    [rows, hist] = await Promise.all([
      readSheet(config.sheetMuralId, "'Providências'!A2:M3000", 0),
      readSheet(config.sheetMuralId, "'Providências – histórico'!A2:E20000", 0).catch(() => []),
    ]);
  } catch {
    return []; // aba ainda não criada
  }
  const porId = new Map<string, Movimento[]>();
  for (const h of hist) {
    if (!h[0]) continue;
    const l = porId.get(h[0].trim()) || [];
    l.push({ em: (h[1] || "").slice(0, 16), por: h[2] || "", situacao: ((h[3] || "").trim() === "editada" || (h[3] || "").trim() in SITUACOES_PROV ? h[3].trim() : "pendente") as Movimento["situacao"], nota: h[4] || "" });
    porId.set(h[0].trim(), l);
  }
  return rows
    .filter((r) => r[0] && r[3])
    .map((r) => ({
      id: r[0].trim(),
      em: (r[1] || "").slice(0, 16),
      por: r[2] || "",
      para: (r[3] || "").trim(),
      processo: r[4] || "",
      origem: r[5] || "",
      descricao: r[6] || "",
      prazo: (r[7] || "").trim().slice(0, 10),
      urgente: /^sim$/i.test((r[8] || "").trim()),
      situacao: ((r[9] || "").trim() in SITUACOES_PROV ? r[9].trim() : "pendente") as SituacaoProv,
      resposta: r[10] || "",
      alteradoPor: r[11] || "",
      alteradoEm: (r[12] || "").slice(0, 16),
      historico: porId.get(r[0].trim()) || [],
    }));
}

/** Com o colaborador (falta fazer). */
export const comServidor = (p: Pick<Providencia, "situacao">) => p.situacao === "pendente" || p.situacao === "andamento" || p.situacao === "ajuste";
/** Ainda não encerrada pelo juiz (inclui as cumpridas aguardando conferência). */
export const aberta = (p: Pick<Providencia, "situacao">) => comServidor(p) || p.situacao === "cumprida";

/** Abertas primeiro: urgentes, depois por prazo, depois pela data do pedido. */
export function ordenarProv(l: Providencia[]) {
  const data = (s: string) => s.replace(/^(\d{2})\/(\d{2})\/(\d{4})(.*)$/, "$3-$2-$1$4");
  return [...l].sort((a, b) =>
    Number(b.urgente) - Number(a.urgente) ||
    (a.prazo || "9999").localeCompare(b.prazo || "9999") ||
    data(a.em).localeCompare(data(b.em)),
  );
}

export async function gravarProvidencia(
  op: "criar" | "situacao" | "editar",
  d: Partial<Omit<Providencia, "em" | "alteradoPor" | "alteradoEm" | "historico">> & { por: string; nota?: string; anterior?: string },
): Promise<{ ok?: boolean; erro?: string; avisado?: number }> {
  if (demoMode || !googleConfigured || !config.sheetMuralId) {
    const lista = exemplo();
    const agora = new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" }).replace(",", "").slice(0, 16);
    if (op === "criar") {
      lista.push({
        id: Math.random().toString(36).slice(2, 10), em: agora, por: d.por, para: d.para || "", processo: d.processo || "",
        origem: d.origem || "", descricao: d.descricao || "", prazo: d.prazo || "", urgente: Boolean(d.urgente),
        situacao: "pendente", resposta: "", alteradoPor: "", alteradoEm: "", historico: [{ em: agora, por: d.por, situacao: "pendente", nota: "Pedido criado" }],
      });
      return { ok: true, avisado: 1 };
    }
    const p = lista.find((x) => x.id === d.id);
    if (!p) return { erro: "Providência não encontrada." };
    if (op === "editar") {
      Object.assign(p, { para: d.para, processo: d.processo || "", origem: d.origem || "", descricao: d.descricao || "", prazo: d.prazo || "", urgente: Boolean(d.urgente) });
      p.historico.push({ em: agora, por: d.por, situacao: "editada", nota: d.nota || "" });
      p.alteradoPor = d.por;
      p.alteradoEm = agora;
      return { ok: true, avisado: 1 };
    }
    if (d.situacao) p.situacao = d.situacao;
    if (d.nota) p.resposta = d.nota;
    p.historico.push({ em: agora, por: d.por, situacao: p.situacao, nota: d.nota || "" });
    p.alteradoPor = d.por;
    p.alteradoEm = agora;
    return { ok: true };
  }
  const r = await chamar<{ ok?: boolean; erro?: string; avisado?: number }>({ acao: "providencia", op, ...d });
  return r || { erro: "Não foi possível salvar agora. Tente de novo em alguns minutos." };
}
