import "server-only";
import { config, googleConfigured } from "./config";
import { readSheet } from "./google";

/** E-mails autorizados: variável ALLOWED_EMAILS + aba "Acessos" (coluna A) da planilha do mural. */
export async function allowedEmails(): Promise<Set<string>> {
  const set = new Set(config.allowedEmails);
  if (googleConfigured && config.sheetMuralId) {
    try {
      const rows = await readSheet(config.sheetMuralId, "Acessos!A2:A500", 120);
      for (const r of rows) {
        const e = (r[0] || "").trim().toLowerCase();
        if (e.includes("@")) set.add(e);
      }
    } catch {
      // aba ainda não criada: vale só a lista da variável
    }
  }
  return set;
}

export async function isAllowed(email?: string | null) {
  if (!email) return false;
  return (await allowedEmails()).has(email.toLowerCase());
}

/** Nome cadastrado na coluna B da aba "Acessos" para este e-mail, se houver. */
export async function nomeCadastrado(email?: string | null): Promise<string | null> {
  if (!email || !googleConfigured || !config.sheetMuralId) return null;
  try {
    const rows = await readSheet(config.sheetMuralId, "Acessos!A2:B500", 120);
    const alvo = email.trim().toLowerCase();
    const r = rows.find((l) => (l[0] || "").trim().toLowerCase() === alvo);
    return r?.[1]?.trim() || null;
  } catch {
    return null;
  }
}
