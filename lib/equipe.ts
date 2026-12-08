import "server-only";
import { config, googleConfigured } from "./config";
import { readSheet } from "./google";

/**
 * Aba "Equipe" da planilha do mural, uma linha por pessoa:
 * Setor | Subsetor | Nome | Cargo | Vínculo | Coordena | Atribuições | Ramal | E-mail | WhatsApp | Foto | Ordem | … | P Na ausência
 * (é a mesma aba da ficha de pessoas, lib/pessoas.ts; o e-mail não é mostrado na página Equipe)
 */
export type Pessoa = {
  setor: string; subsetor: string; nome: string; cargo: string; vinculo: string; coordena: boolean;
  atribuicoes: string[]; ramal: string; email: string; whatsapp: string; foto: string; ordem: number; ausencia?: string;
};
export type Grupo = { nome: string; pessoas: Pessoa[] };
export type Setor = { nome: string; coord: Pessoa[]; grupos: Grupo[]; total: number };

/** Ordem dos ramos do organograma; setores não listados entram depois. */
export const RAMOS = ["Gabinete", "Secretaria", "Contadoria", "CEJUSC", "Apoio"] as const;

const sim = (v = "") => /^(s|sim|x|1|true)$/i.test(v.trim());

/** Aceita link de compartilhamento do Drive ou id puro e devolve a URL da imagem. */
function urlFoto(v = "") {
  const t = v.trim();
  if (!t) return "";
  if (/^https?:\/\/lh3\./.test(t)) return t;
  const m = t.match(/\/d\/([\w-]{20,})/) || t.match(/[?&]id=([\w-]{20,})/) || t.match(/^([\w-]{20,})$/);
  return m ? `https://lh3.googleusercontent.com/d/${m[1]}=w300` : t;
}

export async function getEquipe(): Promise<{ juiz: Pessoa | null; setores: Setor[]; total: number; exemplo: boolean }> {
  let pessoas: Pessoa[] = [];
  let exemplo = false;
  if (googleConfigured && config.sheetMuralId) {
    const rows = await readSheet(config.sheetMuralId, "Equipe!A2:P400", 300).catch(() => null);
    pessoas = (rows || [])
      .map((r, i) => ({
        setor: (r[0] || "").trim(), subsetor: (r[1] || "").trim(), nome: (r[2] || "").trim(), cargo: (r[3] || "").trim(),
        vinculo: (r[4] || "").trim(), coordena: sim(r[5]),
        atribuicoes: (r[6] || "").split(/[;\n]/).map((x) => x.trim()).filter(Boolean),
        ramal: (r[7] || "").trim(), email: (r[8] || "").trim(), whatsapp: (r[9] || "").trim(), foto: urlFoto(r[10]),
        ordem: Number(r[11]) || 100 + i,
        ausencia: (r[15] || "").trim(),
      }))
      .filter((p) => p.nome);
  }
  if (pessoas.length === 0) { pessoas = EXEMPLO.map((p, i) => ({ ...p, ordem: i })); exemplo = true; }

  const ehJuiz = (p: Pessoa) => /^ju[ií]z/i.test(p.setor) || /^ju[ií]z/i.test(p.cargo);
  const juiz = pessoas.find(ehJuiz) || null;
  const resto = pessoas.filter((p) => p !== juiz).sort((a, b) => a.ordem - b.ordem);
  const nomes = [...RAMOS, ...[...new Set(resto.map((p) => p.setor || "Outros"))].filter((s) => !(RAMOS as readonly string[]).includes(s))];
  const setores = nomes
    .map((nome) => {
      const doSetor = resto.filter((p) => (p.setor || "Outros") === nome);
      const coord = doSetor.filter((p) => p.coordena);
      const demais = doSetor.filter((p) => !p.coordena);
      const subs = [...new Set(demais.map((p) => p.subsetor))];
      const grupos = subs.map((s) => ({ nome: s, pessoas: demais.filter((p) => p.subsetor === s) }));
      return { nome, coord, grupos, total: doSetor.length };
    })
    .filter((s) => s.total > 0);
  return { juiz, setores, total: resto.length, exemplo };
}

const P = (setor: string, subsetor: string, nome: string, cargo: string, vinculo: string, atrib: string[] = [], coordena = false): Pessoa =>
  ({ setor, subsetor, nome, cargo, vinculo, coordena, atribuicoes: atrib, ramal: "", email: "", whatsapp: "", foto: "", ordem: 0 });

/** Organograma de exemplo, mostrado enquanto a aba "Equipe" da planilha estiver vazia. */
const EXEMPLO: Pessoa[] = [
  P("Juiz", "", "Juiz(a) de Direito", "Juiz(a) de Direito", "Magistrado(a)"),
  P("Gabinete", "", "Assessor(a)", "Assessor(a)", "Comissionado(a)", ["Minutas de decisões e sentenças"]),
  P("Gabinete", "", "Assistente do gabinete", "Assistente", "", ["Despachos", "Apoio nas audiências"]),
  P("Secretaria", "", "Chefe de Secretaria", "Chefe de Secretaria", "Efetivo(a)", [], true),
  P("Secretaria", "Cível", "Servidor(a) do cível", "Servidor(a)", "Efetivo(a)"),
  P("Secretaria", "Criminal", "Servidor(a) do crime", "Servidor(a)", "Efetivo(a)"),
  P("Contadoria", "", "Chefe de Contadoria", "Chefe de Contadoria", "Efetivo(a)", [], true),
  P("Contadoria", "Oficiais de justiça", "Oficial de justiça", "Oficial de justiça", "Efetivo(a)"),
  P("CEJUSC", "", "Conciliador(a)", "Conciliador(a)", ""),
];
