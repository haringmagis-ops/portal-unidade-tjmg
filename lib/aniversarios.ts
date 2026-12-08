import "server-only";
import { config, googleConfigured } from "./config";
import { readSheet } from "./google";
import { chamar } from "./despachos";
import { addDays, ymd } from "./datas";
import { curto, getFichas } from "./pessoas";
import { getUnidade } from "./unidade";

/**
 * Parabéns no dia do aniversário.
 * Os aniversários vêm da ficha de cada pessoa (aba "Equipe", lib/pessoas.ts): Dia, Mês, E-mail, Não exibir,
 * Confirmado em, Mensagem personalizada e Mensagem aprovada em. A aba Aniversariantes ficou só como histórico.
 * Aba "Parabéns": mensagens dos colegas (gravadas pelo Apps Script, ação "parabens").
 * Config!B3: moderação das mensagens ("na hora" ou "aprovar").
 *
 * Regras: a faixa só aparece para quem tem e-mail E foi confirmado pelo administrador.
 * O e-mail só é mostrado na tela do administrador.
 */

export const MSG_PADRAO = "Toda a equipe deseja a você um dia muito especial.";

/** Texto padrão da faixa com o nome da unidade (aba Unidade). */
export async function msgPadrao() {
  const u = await getUnidade();
  return u.nome && u.nome !== "Unidade Judiciária" ? `Toda a equipe da ${u.nome} deseja a você um dia muito especial.` : MSG_PADRAO;
}
export const FRASES = ["Feliz aniversário!", "Muita saúde e paz!", "Parabéns! Um dia muito feliz para você."];
export const MAX_MSG = 280;

export type Aniversariante = {
  linha: number; // linha da aba Equipe
  nome: string; // nome completo (coluna C), usado para conferir a linha no Apps Script
  apelido: string;
  dia: number;
  mes: number;
  setor: string;
  email: string;
  confirmado: string;
  msgPersonalizada: string;
  msgAprovada: string;
  oculto: boolean;
};

export type Parabens = {
  id: string;
  data: string; // aaaa-mm-dd do aniversário
  para: string;
  paraNome: string;
  de: string;
  deEmail: string;
  quando: string;
  texto: string;
  situacao: "visivel" | "pendente" | "vetada";
  decididoPor: string;
  decididoEm: string;
};

export type Modo = "na hora" | "aprovar";

const ativo = () => googleConfigured && Boolean(config.sheetMuralId);

export async function getAniversariantes(revalidate = 60): Promise<Aniversariante[]> {
  if (!ativo()) return [];
  const fichas = await getFichas(revalidate);
  return fichas
    .map((f) => ({
      linha: f.linha,
      nome: f.nome,
      apelido: curto(f),
      dia: f.dia,
      mes: f.mes,
      setor: f.cargo,
      email: f.email,
      confirmado: f.confirmado,
      msgPersonalizada: f.msg,
      msgAprovada: f.msgAprovada,
      oculto: f.naoExibir,
    }))
    .filter((a) => a.dia >= 1 && a.dia <= 31 && a.mes >= 1 && a.mes <= 12);
}

export async function getParabens(revalidate = 0): Promise<Parabens[]> {
  if (!ativo()) return [];
  try {
    const rows = await readSheet(config.sheetMuralId, "'Parabéns'!A2:K5000", revalidate);
    return rows
      .filter((r) => r[0])
      .map((r) => ({
        id: r[0].trim(),
        data: (r[1] || "").trim(),
        para: (r[2] || "").trim().toLowerCase(),
        paraNome: (r[3] || "").trim(),
        de: (r[4] || "").trim(),
        deEmail: (r[5] || "").trim().toLowerCase(),
        quando: (r[6] || "").trim(),
        texto: (r[7] || "").trim(),
        situacao: (["visivel", "pendente", "vetada"].includes((r[8] || "").trim()) ? r[8].trim() : "pendente") as Parabens["situacao"],
        decididoPor: (r[9] || "").trim(),
        decididoEm: (r[10] || "").trim(),
      }));
  } catch {
    return []; // aba ainda não criada
  }
}

export async function getModo(revalidate = 60): Promise<Modo> {
  if (!ativo()) return "na hora";
  try {
    const rows = await readSheet(config.sheetMuralId, "Config!A3:B3", revalidate);
    return (rows[0]?.[1] || "").trim() === "aprovar" ? "aprovar" : "na hora";
  } catch {
    return "na hora";
  }
}

/** Texto que a pessoa vê: o personalizado só depois de aprovado; senão, o padrão. */
export function textoDe(a: Aniversariante, padrao = MSG_PADRAO) {
  return a.msgPersonalizada && a.msgAprovada ? a.msgPersonalizada : padrao;
}

/** Data (aaaa-mm-dd) em que o aniversário cai no ano de `hoje`. 29/02 vira 28/02 em ano não bissexto. */
export function dataNoAno(a: Pick<Aniversariante, "dia" | "mes">, ano: number) {
  let dia = a.dia;
  if (a.mes === 2 && dia === 29 && !(ano % 4 === 0 && (ano % 100 !== 0 || ano % 400 === 0))) dia = 28;
  return `${ano}-${String(a.mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}

/** Recebe a faixa: tem e-mail, foi confirmado e não pediu para não aparecer. */
export function recebeFaixa(a: Aniversariante) {
  return Boolean(a.email && a.confirmado && !a.oculto);
}

export function deHoje(lista: Aniversariante[], hoje = ymd()) {
  const ano = Number(hoje.slice(0, 4));
  return lista.filter((a) => dataNoAno(a, ano) === hoje);
}

/** Próximos `dias` dias a partir de hoje (inclusive), em ordem de data. */
export function proximos(lista: Aniversariante[], dias = 30, hoje = ymd()) {
  const fim = addDays(hoje, dias);
  const ano = Number(hoje.slice(0, 4));
  return lista
    .map((a) => {
      let d = dataNoAno(a, ano);
      if (d < hoje) d = dataNoAno(a, ano + 1);
      return { ...a, data: d };
    })
    .filter((a) => a.data <= fim)
    .sort((x, y) => x.data.localeCompare(y.data) || x.nome.localeCompare(y.nome));
}

type Res = { ok?: boolean; erro?: string; id?: string; situacao?: string };
const falha: Res = { erro: "Não foi possível registrar agora." };

export async function enviarParabens(p: { para: string; paraNome: string; dia: string; de: string; deEmail: string; texto: string }) {
  return (await chamar<Res>({ acao: "parabens", op: "enviar", ...p, texto: p.texto.slice(0, MAX_MSG) })) || falha;
}
export async function decidirParabens(id: string, situacao: "visivel" | "vetada", por: string) {
  return (await chamar<Res>({ acao: "parabens", op: "decidir", id, situacao, por })) || falha;
}
export async function marcarAniversariante(op: "confirmar" | "aprovarTexto", linha: number, nome: string, valor: boolean, por: string) {
  return (await chamar<Res>({ acao: "parabens", op, linha, nome, valor, por })) || falha;
}
export async function definirModo(modo: Modo) {
  return (await chamar<Res>({ acao: "parabens", op: "modo", modo })) || falha;
}
