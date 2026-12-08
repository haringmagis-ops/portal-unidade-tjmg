export const TZ = "America/Sao_Paulo";

/**
 * Credencial da conta de serviço (só leitura). Aceita em GOOGLE_SA_PRIVATE_KEY:
 * - o conteúdo inteiro do arquivo .json baixado do Google Cloud; ou
 * - só a chave privada ("-----BEGIN PRIVATE KEY-----...").
 */
function saCred(): { email: string; key: string } {
  const raw = (process.env.GOOGLE_SA_PRIVATE_KEY || "").trim();
  const defEmail = process.env.GOOGLE_SA_EMAIL || "";
  if (raw.startsWith("{")) {
    try {
      const j = JSON.parse(raw) as { client_email?: string; private_key?: string };
      return { email: j.client_email || defEmail, key: (j.private_key || "").replace(/\\n/g, "\n") };
    } catch {
      return { email: defEmail, key: "" };
    }
  }
  return { email: defEmail, key: raw.replace(/^"|"$/g, "").replace(/\\n/g, "\n") };
}

export const config = {
  formUrl: process.env.FORM_URL || "",
  sheetMuralId: process.env.SHEET_MURAL_ID || "",
  /** Sem planilha própria de assinaturas, a fila fica na aba "Pendentes" da planilha do portal. */
  sheetAssinaturasId: process.env.SHEET_ASSINATURAS_ID || process.env.SHEET_MURAL_ID || "",
  /** Formulário da OAB (endereço público .../forms/d/e/ID/viewform) e planilha de respostas. */
  oabFormUrl: process.env.OAB_FORM_URL || "",
  /** Sem formulário da OAB, as indicações ficam na aba "Respostas" da planilha do portal. */
  sheetOabId: process.env.SHEET_OAB_ID || process.env.SHEET_MURAL_ID || "",
  saEmail: saCred().email,
  saKey: saCred().key,
  allowedEmails: (process.env.ALLOWED_EMAILS || process.env.MAGISTRADO_EMAILS || "")
    .split(/[,;\s]+/)
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),
};

/** Login com Google configurado? */
export const GOOGLE_CLIENT_ID =
  process.env.AUTH_GOOGLE_ID || "";

/** Login com Google configurado? Só falta a chave secreta do cliente OAuth (AUTH_GOOGLE_SECRET). */
export const authConfigured = Boolean(process.env.AUTH_GOOGLE_SECRET && GOOGLE_CLIENT_ID);

/** Conta de serviço configurada (dados reais)? */
export const googleConfigured = Boolean(config.saEmail && config.saKey);

/**
 * Sem login configurado, o portal só abre no computador do desenvolvedor (modo demonstração).
 * Publicado sem login, ele fica bloqueado.
 */
export const demoMode = !authConfigured && process.env.NODE_ENV !== "production";
