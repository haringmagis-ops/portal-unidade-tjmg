import "server-only";
import { chamar } from "./despachos";
import { getUnidade } from "./unidade";

/**
 * Produtividade do gabinete: o Apps Script (ação "produtividade") lê a planilha de controle de minutas
 * informada na aba Unidade ("Planilha de produtividade do gabinete"), com a conta do juiz, e devolve só
 * totais conferidos a partir das linhas. A planilha não precisa ser compartilhada com a conta de serviço.
 * Guardado 10 minutos no Apps Script e 10 minutos aqui.
 */

export type Contagem = Record<string, number>;
export type PorResp = Record<string, { total: number } & Contagem>;
export type Mes = {
  aba: string; mes: number; total: number; tipo: Contagem; resp: PorResp; just: Contagem; sis: Contagem;
  semTipo: number; foraDoMes: number; dataInvalida: number; dias: Contagem;
};
export type Produtividade = { ok?: boolean; erro?: string; ano: number; geradoEm: string; meses: Mes[]; duplicadas: number; avisos: string[] };

export const TIPOS = ["Decisão", "Despacho", "Sentença"] as const;

let memo: { em: number; id: string; dados: Produtividade } | null = null;

/** Link da planilha configurada, ou "" se o painel estiver desligado. */
export async function planilhaGabinete() {
  const id = (await getUnidade()).planilhaProdutividade;
  return id ? `https://docs.google.com/spreadsheets/d/${id}/edit` : "";
}

export async function getProdutividadeGabinete(): Promise<Produtividade | null | "sem-planilha"> {
  const id = (await getUnidade()).planilhaProdutividade;
  if (!id) return "sem-planilha";
  if (memo && memo.id === id && Date.now() - memo.em < 10 * 60 * 1000) return memo.dados;
  const r = await chamar<Produtividade>({ acao: "produtividade", planilha: id });
  if (!r?.ok || !Array.isArray(r.meses)) return null;
  memo = { em: Date.now(), id, dados: r };
  return r;
}
