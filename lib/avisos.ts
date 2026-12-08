import "server-only";
import { config, demoMode, googleConfigured } from "./config";
import { readSheet } from "./google";
import { chamar } from "./despachos";
import { addDays, parseBrDate, ymd } from "./datas";

/**
 * Avisos do gabinete (aba "Avisos" da planilha do mural).
 * Colunas: A Data, B Título, C Texto, D Publicar?, E Categoria, F Válido até,
 * G Enviado por, H Situação, I ID, J E-mail do autor, K Decisão.
 * Linhas antigas, sem situação, valem como publicadas (se D não for "NÃO").
 */

export const CATEGORIAS = ["Informativo", "Prazo", "Plantão", "Sistema fora do ar", "Outro"] as const;

export const SITUACOES_AVISO = {
  pendente: "Aguardando validação",
  publicado: "Publicado",
  recusado: "Recusado",
  cumprido: "Cumprido",
  retirado: "Excluído",
} as const;
export type SituacaoAviso = keyof typeof SITUACOES_AVISO;

export type AvisoCompleto = {
  id: string;
  data: string; // aaaa-mm-dd
  titulo: string;
  texto: string;
  categoria: string;
  validade: string; // aaaa-mm-dd ou ""
  por: string;
  email: string;
  situacao: SituacaoAviso;
  decisao: string;
};

const memoria: AvisoCompleto[] = [];
let semeado = false;
function exemplo() {
  if (!semeado) {
    semeado = true;
    const h = ymd();
    memoria.push(
      { id: "a1", data: h, titulo: "Pedidos de assinatura só pelo portal", texto: "O pedido urgente avisa o juiz na hora. Pedidos por mensagem não entram na fila.", categoria: "Informativo", validade: "", por: "Juiz(a) da unidade", email: "", situacao: "publicado", decisao: "" },
      { id: "a2", data: h, titulo: "PJe instável à tarde", texto: "O TJMG avisou manutenção entre 14h e 16h.", categoria: "Sistema fora do ar", validade: addDays(h, 1), por: "Servidora E", email: "", situacao: "pendente", decisao: "" },
    );
  }
  return memoria;
}

export async function getAvisos(): Promise<AvisoCompleto[]> {
  if (demoMode || !googleConfigured || !config.sheetMuralId) return [...exemplo()];
  const rows = await readSheet(config.sheetMuralId, "Avisos!A2:K500", 0);
  const out: AvisoCompleto[] = [];
  rows.forEach((r, i) => {
    if (!r[1]) return;
    const sit = (r[7] || "").trim().toLowerCase();
    const situacao: SituacaoAviso =
      sit in SITUACOES_AVISO ? (sit as SituacaoAviso) : /^n(ã|a)o$/i.test((r[3] || "").trim()) ? "retirado" : "publicado";
    out.push({
      id: (r[8] || "").trim() || `linha-${i + 2}`,
      data: parseBrDate(r[0]) || "",
      titulo: r[1],
      texto: r[2] || "",
      categoria: (r[4] || "").trim(),
      validade: parseBrDate(r[5]) || "",
      por: (r[6] || "").trim(),
      email: (r[9] || "").trim().toLowerCase(),
      situacao,
      decisao: (r[10] || "").trim(),
    });
  });
  return out.sort((a, b) => b.data.localeCompare(a.data));
}

/** No painel: publicados e dentro da validade. */
export function visiveis(a: AvisoCompleto[], hoje = ymd()) {
  return a.filter((x) => x.situacao === "publicado" && (!x.validade || x.validade >= hoje));
}

export type OpAviso = "enviar" | "publicar" | "recusar" | "cumprido" | "retirar" | "editar";

export async function gravarAviso(
  op: OpAviso,
  d: { id?: string; titulo?: string; texto?: string; categoria?: string; validade?: string; motivo?: string; publicar?: boolean; por: string; email: string },
): Promise<{ ok?: boolean; erro?: string }> {
  if (demoMode || !googleConfigured || !config.sheetMuralId) {
    const lista = exemplo();
    if (op === "enviar") {
      lista.unshift({
        id: Math.random().toString(36).slice(2, 10), data: ymd(), titulo: d.titulo || "", texto: d.texto || "", categoria: d.categoria || "",
        validade: d.validade || "", por: d.por, email: d.email, situacao: d.publicar ? "publicado" : "pendente", decisao: "",
      });
      return { ok: true };
    }
    const a = lista.find((x) => x.id === d.id);
    if (!a) return { erro: "Aviso não encontrado." };
    if (d.titulo) a.titulo = d.titulo;
    if (d.texto !== undefined) a.texto = d.texto;
    if (d.categoria !== undefined) a.categoria = d.categoria;
    if (d.validade !== undefined) a.validade = d.validade;
    const sit: Partial<Record<OpAviso, SituacaoAviso>> = { publicar: "publicado", recusar: "recusado", cumprido: "cumprido", retirar: "retirado" };
    if (sit[op]) a.situacao = sit[op]!;
    if (op === "recusar") a.decisao = d.motivo || "";
    return { ok: true };
  }
  const r = await chamar<{ ok?: boolean; erro?: string }>({ acao: "aviso", op, ...d });
  return r || { erro: "Não foi possível salvar agora. Tente de novo em alguns minutos." };
}
