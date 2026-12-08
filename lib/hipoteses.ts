/** Hipóteses legais de prioridade de tramitação aceitas no pedido avulso da advocacia. */
export const HIPOTESES = [
  { id: "idoso", rotulo: "Parte com 60 anos ou mais", base: "art. 1.048, I, do CPC e art. 71 da Lei 10.741/2003" },
  { id: "idoso80", rotulo: "Parte com 80 anos ou mais (prioridade especial)", base: "art. 71, § 5º, da Lei 10.741/2003" },
  { id: "doenca", rotulo: "Parte com doença grave", base: "art. 1.048, I, do CPC c/c art. 6º, XIV, da Lei 7.713/1988" },
  { id: "pcd", rotulo: "Parte com deficiência", base: "art. 9º, VII, da Lei 13.146/2015" },
  { id: "eca", rotulo: "Criança ou adolescente (procedimento do ECA)", base: "art. 1.048, II, do CPC e art. 152, § 1º, do ECA" },
  { id: "violencia", rotulo: "Vítima de violência doméstica e familiar", base: "art. 1.048, III, do CPC" },
  { id: "preso", rotulo: "Réu preso", base: "processo criminal com réu preso – art. 5º, LXXVIII, da CF" },
  { id: "ms", rotulo: "Mandado de segurança ou habeas corpus", base: "art. 20 da Lei 12.016/2009 (o habeas corpus tem precedência sobre o mandado de segurança)" },
  { id: "hediondo", rotulo: "Processo que apura crime hediondo", base: "art. 394-A do CPP" },
  { id: "licitacao", rotulo: "Causa sobre normas gerais de licitação e contratação", base: "art. 1.048, IV, do CPC" },
  { id: "outra", rotulo: "Outra hipótese prevista em lei", base: "" },
] as const;

export type HipoteseId = (typeof HIPOTESES)[number]["id"];

/** Texto curto gravado no pedido: "Rótulo (base legal)". */
export function descreverHipotese(id: string, dispositivo: string): string | null {
  const h = HIPOTESES.find((x) => x.id === id);
  if (!h) return null;
  if (h.id === "outra") return dispositivo ? `Outra hipótese legal (${dispositivo})` : null;
  return `${h.rotulo} (${h.base})`;
}

/** Separa a hipótese gravada no início do motivo: "[hipótese] motivo". */
export function separarHipotese(motivo: string): { hipotese: string; texto: string } {
  const m = motivo.match(/^\[([^\]]+)\]\s*([\s\S]*)$/);
  return m ? { hipotese: m[1], texto: m[2] } : { hipotese: "", texto: motivo };
}
