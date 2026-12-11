/** Apresentação dos textos livres das providências (pedido do juiz, 11/12/2026):
 *  quem escreve EM CAIXA ALTA aparece com inicial maiúscula e pontuação final —
 *  só na exibição; o texto gravado na planilha não muda. */

const SIGLAS = ["INSS", "SEEU", "BNMP", "DEPOL", "CPHA", "DJE", "OAB", "CEJUSC", "AIJ", "ANPP", "TJMG", "CNJ", "RPV", "BPM", "MP", "HC", "CPF", "SISBAJUD", "CAC", "FAC"];

export function apresentarTexto(s: string): string {
  let t = (s || "").trim();
  if (!t) return t;
  const letras = t.replace(/[^A-Za-zÀ-ÿ]/g, "");
  const caps = letras.replace(/[^A-ZÀ-Þ]/g, "");
  if (letras.length > 12 && caps.length / Math.max(letras.length, 1) > 0.7) {
    t = t.toLowerCase();
    for (const g of SIGLAS) t = t.replace(new RegExp("\\b" + g.toLowerCase() + "\\b", "g"), g);
    t = t.replace(/\bpje\b/g, "PJe");
    t = t.replace(/\bdr(a?)\.? /g, (_m, a) => (a ? "Dra. " : "Dr. "));
  }
  t = t.replace(/(^|[.!?]\s+|\n\s*)([a-zà-ÿ])/g, (_m, antes, ch) => antes + ch.toUpperCase());
  if (!/[.!?…:,;]$/.test(t)) t += ".";
  return t;
}
