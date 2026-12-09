import "server-only";
import { config, demoMode, googleConfigured } from "./config";
import { readSheet } from "./google";
import { chamar } from "./despachos";
import { acessoRaioX } from "./papel";
import { montar, type Item, type Json, type Modelo } from "./raiox-modelo";
import type { User } from "./user";

/**
 * Raio-X da comarca.
 * - O arquivo de cada rodada (JSON da skill "painel-saude-comarca") fica numa pasta do Drive do Apps Script
 *   (ação "raiox"); a aba "Raio-X" da planilha do mural registra as rodadas:
 *   A ID do arquivo · B Data de corte · C Válida até · D Enviada em · E Enviada por · F Versão · G Frentes · H Itens · I Situação
 * - "Feito" vai para a aba "Raio-X feitos": A ID da rodada · B Chave · C Marcado por · D Em
 * - Juiz, assessor do juiz e Chefe de Secretaria veem tudo; os demais, só o que é do seu setor (pela ficha da tela Pessoas).
 */

export type Rodada = { id: string; dataCorte: string; validoAte: string; enviadaEm: string; enviadaPor: string };
export type Diagnostico = {
  recortes: { id: string; nome: string; cobertura: string; kpis: { nome: string; valor: unknown; unidade?: string; status?: string; ref?: string }[];
    equilibrio: { gabinete: number; secretaria: number; externo: number } | null; leitura: string;
    filas: { rotulo: string; valor: number; grupo: string; mediana: number | null; maximo: number | null }[] }[];
  metodo: { resumo: string; limitacoes: string[]; lacunas: { item: string; motivo: string }[]; fontes: { fonte: string; lido: string; quando: string; cobertura: string }[] };
};

/** Como a pessoa vê o Raio-X. */
export type Visao = {
  completo: boolean;
  setor: "gabinete" | "secretaria" | null;
  recortes: string[] | null;    // secretaria cível ou criminal; null = todos
  rotulo: string;               // "o gabinete", "a Secretaria criminal"...
  podeEnviar: boolean;
  podeProvidencia: boolean;
};

/** Como a pessoa vê o Raio-X; null = sem acesso (só juízes, assessor do juiz e Chefe de Secretaria). */
export async function visaoDe(u: User): Promise<Visao | null> {
  const a = await acessoRaioX(u);
  if (!a.ver) return null;
  return { completo: true, setor: null, recortes: null, rotulo: "a equipe", podeEnviar: a.enviar, podeProvidencia: a.atribuir };
}

/** Itens que a pessoa pode ver (nunca vão ao navegador os de outros setores). */
export function itensDe(v: Visao, itens: Item[]): Item[] {
  if (v.completo) return itens;
  if (!v.setor) return [];
  return itens.filter((i) => i.q === v.setor && (!v.recortes || v.recortes.includes(i.r)));
}

async function rodadas(): Promise<Rodada[]> {
  if (!googleConfigured || !config.sheetMuralId) return [];
  const rows = await readSheet(config.sheetMuralId, "'Raio-X'!A2:I500", 30).catch(() => []);
  return rows
    .filter((r) => (r[0] || "").trim() && /publicada/i.test(r[8] || ""))
    .map((r) => ({ id: r[0].trim(), dataCorte: (r[1] || "").trim(), validoAte: (r[2] || "").trim(), enviadaEm: (r[3] || "").trim(), enviadaPor: (r[4] || "").trim() }));
}

let memo: { id: string; modelo: Modelo; diag: Diagnostico; texto: string } | null = null;

function diagnostico(D: Json): Diagnostico {
  const arr = (v: unknown) => (Array.isArray(v) ? v : []);
  return {
    recortes: arr(D.recortes).map((r: Json) => ({
      id: String(r.id || ""), nome: String(r.nome || ""), cobertura: String(r.cobertura || ""),
      kpis: arr(r.kpis).filter((k: Json) => !/Conclusos há mais de 100/i.test(String(k.nome))).map((k: Json) => ({ nome: String(k.nome || ""), valor: k.valor ?? null, unidade: k.unidade ? String(k.unidade) : undefined, status: k.status ? String(k.status) : undefined, ref: k.ref ? String(k.ref) : undefined })),
      equilibrio: r.equilibrio && typeof r.equilibrio === "object" ? { gabinete: Number(r.equilibrio.gabinete) || 0, secretaria: Number(r.equilibrio.secretaria) || 0, externo: Number(r.equilibrio.externo) || 0 } : null,
      leitura: String(r.equilibrioLeitura || ""),
      filas: arr(r.filas).filter((f: Json) => !/^Demais/.test(String(f.rotulo))).slice(0, 12).map((f: Json) => ({ rotulo: String(f.rotulo || ""), valor: Number(f.valor) || 0, grupo: String(f.grupo || ""), mediana: f.mediana ?? null, maximo: f.maximo ?? null })),
    })),
    metodo: {
      resumo: String(D.metodo?.resumo || ""),
      limitacoes: arr(D.metodo?.limitacoes).map(String),
      lacunas: arr(D.metodo?.lacunas).map((l: Json) => ({ item: String(l.item || ""), motivo: String(l.motivo || "") })),
      fontes: arr(D.metodo?.fontes).map((f: Json) => ({ fonte: String(f.fonte || ""), lido: String(f.lido || ""), quando: String(f.quando || ""), cobertura: String(f.cobertura || "") })),
    },
  };
}

/** Rodada no ar (a última publicada). null = nenhuma; undefined = não foi possível ler. */
export async function rodadaAtual(): Promise<{ rodada: Rodada; modelo: Modelo; diag: Diagnostico; texto: string } | null | undefined> {
  // Só no computador do desenvolvedor: RAIOX_DEMO=caminho/do/arquivo.json mostra a página com um arquivo local.
  if (demoMode && process.env.RAIOX_DEMO) {
    const { readFile } = await import("node:fs/promises");
    const texto = await readFile(process.env.RAIOX_DEMO, "utf8");
    const D = JSON.parse(texto) as Json;
    const modelo = montar(D);
    return { rodada: { id: "demo", dataCorte: modelo.dataCorte || "", validoAte: modelo.validoAte || "", enviadaEm: "—", enviadaPor: "demonstração" }, modelo, diag: diagnostico(D), texto };
  }
  const lista = await rodadas();
  const r = lista[lista.length - 1];
  if (!r) return null;
  if (memo && memo.id === r.id) return { rodada: r, modelo: memo.modelo, diag: memo.diag, texto: memo.texto };
  const res = await chamar<{ ok?: boolean; json?: string; erro?: string }>({ acao: "raiox", op: "ler", id: r.id });
  if (!res?.ok || !res.json) return undefined;
  try {
    const D = JSON.parse(res.json) as Json;
    memo = { id: r.id, modelo: montar(D), diag: diagnostico(D), texto: res.json };
    return { rodada: r, modelo: memo.modelo, diag: memo.diag, texto: memo.texto };
  } catch {
    return undefined;
  }
}

/** Chaves marcadas como feitas nesta rodada. */
export async function feitosDa(rodadaId: string): Promise<string[]> {
  if (!googleConfigured || !config.sheetMuralId) return [];
  const rows = await readSheet(config.sheetMuralId, "'Raio-X feitos'!A2:B5000", 0).catch(() => []);
  return rows.filter((r) => (r[0] || "").trim() === rodadaId).map((r) => (r[1] || "").trim());
}

export type Atribuicao = { para: string; prazo: string; urg: boolean; sit: string };

/** Atribuições desta rodada (aba "Raio-X atribuídos"), com a situação atual da providência (aba "Providências"). */
export async function atribuicoesDa(rodadaId: string): Promise<Record<string, Atribuicao>> {
  if (!googleConfigured || !config.sheetMuralId) return {};
  const [rows, prov] = await Promise.all([
    readSheet(config.sheetMuralId, "'Raio-X atribuídos'!A2:H5000", 0).catch(() => []),
    readSheet(config.sheetMuralId, "'Providências'!A2:J5000", 0).catch(() => []),
  ]);
  const sit = new Map(prov.map((r) => [(r[0] || "").trim(), (r[9] || "").trim()]));
  const out: Record<string, Atribuicao> = {};
  for (const r of rows) {
    if ((r[0] || "").trim() !== rodadaId) continue;
    out[(r[1] || "").trim()] = { para: (r[2] || "").trim(), prazo: (r[3] || "").trim(), urg: /SIM/i.test(r[4] || ""), sit: sit.get((r[7] || "").trim()) || "pendente" };
  }
  return out;
}
