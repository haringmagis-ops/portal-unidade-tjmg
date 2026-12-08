import "server-only";
import { config, demoMode, googleConfigured } from "./config";
import { readSheet } from "./google";
import { chamar } from "./despachos";

/** Reações da equipe aos avisos do gabinete (aba "Reações avisos" da planilha do mural). */
export const EMOJIS = { coracao: "❤️", aplausos: "👏", joia: "👍", surpresa: "😮" } as const;
export type Emoji = keyof typeof EMOJIS;

export type Reacao = { aviso: string; emoji: Emoji; nome: string; email: string };

const memoria: Reacao[] = [
  { aviso: "a1", emoji: "joia", nome: "Chefe de Secretaria (exemplo)", email: "chefia@exemplo.com" },
  { aviso: "a1", emoji: "coracao", nome: "Servidora A (exemplo)", email: "julia@x" },
];

export async function getReacoes(): Promise<Reacao[]> {
  if (demoMode || !googleConfigured || !config.sheetMuralId) return [...memoria];
  try {
    const rows = await readSheet(config.sheetMuralId, "'Reações avisos'!A2:E20000", 0);
    return rows
      .filter((r) => r[0] && r[1] in EMOJIS)
      .map((r) => ({ aviso: r[0].trim(), emoji: r[1] as Emoji, nome: (r[2] || "").trim(), email: (r[3] || "").trim().toLowerCase() }));
  } catch {
    return []; // aba ainda não criada
  }
}

/** Liga/desliga a reação da pessoa. Devolve o id definitivo do aviso (avisos antigos ganham id na hora). */
export async function alternarReacao(r: Reacao): Promise<{ ok?: boolean; erro?: string; id?: string }> {
  if (demoMode || !googleConfigured || !config.sheetMuralId) {
    const i = memoria.findIndex((x) => x.aviso === r.aviso && x.emoji === r.emoji && x.email === r.email);
    if (i >= 0) memoria.splice(i, 1);
    else memoria.push(r);
    return { ok: true, id: r.aviso };
  }
  const res = await chamar<{ ok?: boolean; erro?: string; id?: string }>({ acao: "reagir", aviso: r.aviso, emoji: r.emoji, nome: r.nome, email: r.email });
  return res || { erro: "Não foi possível registrar agora." };
}

/** Resumo por aviso: contagem e nomes por emoji, e o que eu marquei. */
export function resumir(lista: Reacao[], avisoId: string, meuEmail: string) {
  const out: Record<string, { n: number; nomes: string[]; meu: boolean }> = {};
  for (const k of Object.keys(EMOJIS)) out[k] = { n: 0, nomes: [], meu: false };
  const pessoas = new Set<string>();
  for (const r of lista) {
    if (r.aviso !== avisoId) continue;
    out[r.emoji].n++;
    out[r.emoji].nomes.push(r.nome.split(" ")[0]);
    if (r.email === meuEmail) out[r.emoji].meu = true;
    pessoas.add(r.email);
  }
  return { porEmoji: out, pessoas: pessoas.size };
}
