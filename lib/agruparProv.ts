import type { Providencia } from "./providencias";
import { ordenarProv } from "./providencias";
import type { Evento } from "./eventos";

/**
 * Agrupamentos da lista de providências (Providências 3.0): por evento, processo,
 * setor, pessoa (quem está com ela) ou situação — critério escolhido nos chips.
 */

export const CRITERIOS = { ordem: "Na ordem", evento: "Evento", processo: "Processo", setor: "Setor", pessoa: "Pessoa", situacao: "Situação", justica: "Justiça" } as const;
export type Criterio = keyof typeof CRITERIOS;

const SIT_ROTULO: Record<string, string> = {
  pendente: "Na fila, sem responsável",
  andamento: "Em andamento",
  aguardando: "Aguardando terceiro",
  cumprida: "Cumpridas, aguardando conferência",
  ajuste: "Reabertas para ajuste",
  finalizada: "Finalizadas",
  cancelada: "Canceladas",
};

export function agruparProv(lista: Providencia[], criterio: Criterio, eventos: Evento[]): { chave: string; rotulo: string; itens: Providencia[] }[] {
  const l = ordenarProv(lista);
  if (criterio === "ordem") return l.length ? [{ chave: "", rotulo: "", itens: l }] : [];
  const nomeEv = new Map(eventos.map((e) => [e.id, e.nome]));
  const chaveDe = (p: Providencia): [string, string] => {
    if (criterio === "evento") return p.eventoId ? [p.eventoId, nomeEv.get(p.eventoId) || "Evento encerrado"] : ["", "Sem evento"];
    if (criterio === "processo") return p.processo ? [p.processo, `Processo ${p.processo}`] : ["", "Sem processo"];
    if (criterio === "justica") return p.sistema ? [p.sistema, p.sistema] : ["", "Sem indicação de justiça"];
    if (criterio === "setor") {
      const s = p.setorDestino || "";
      return s ? [s, `Setor: ${s}`] : ["", "Para uma pessoa certa"];
    }
    if (criterio === "pessoa") {
      const quem = p.responsavel || p.para;
      return quem ? [quem, `Com ${quem}`] : [`fila:${p.setorDestino}`, `Fila do setor ${p.setorDestino} — sem responsável`];
    }
    return [p.situacao, SIT_ROTULO[p.situacao] || p.situacao];
  };
  const mapa = new Map<string, { chave: string; rotulo: string; itens: Providencia[] }>();
  for (const p of l) {
    const [chave, rotulo] = chaveDe(p);
    const g = mapa.get(chave) || { chave, rotulo, itens: [] };
    g.itens.push(p);
    mapa.set(chave, g);
  }
  // Grupos com urgência primeiro; "Sem evento"/"Sem processo" por último.
  return [...mapa.values()].sort((a, b) => {
    const vazio = (g: { chave: string }) => (g.chave === "" ? 1 : 0);
    const urg = (g: { itens: Providencia[] }) => (g.itens.some((p) => p.urgente) ? 0 : 1);
    return vazio(a) - vazio(b) || urg(a) - urg(b) || a.rotulo.localeCompare(b.rotulo, "pt-BR");
  });
}
