import "server-only";
import { config, googleConfigured } from "./config";
import { readSheet } from "./google";
import { chamar } from "./despachos";

/** Usuários com acesso ao portal: aba "Acessos" da planilha do mural (A e-mail, B nome, C cargo/setor). */
export type Usuario = { email: string; nome: string; cargo: string };

export async function listarUsuarios(): Promise<Usuario[] | null> {
  if (!googleConfigured || !config.sheetMuralId) {
    return [
      { email: "juiz@exemplo.com", nome: "Juiz(a) da unidade", cargo: "Juiz" },
      { email: "chefia@exemplo.com", nome: "Chefe de Secretaria (exemplo)", cargo: "Chefe de Secretaria" },
      { email: "servidor@exemplo.com", nome: "Servidor Exemplo", cargo: "Secretaria Cível" },
    ];
  }
  try {
    const rows = await readSheet(config.sheetMuralId, "Acessos!A2:C500", 0);
    return rows
      .map((r) => ({ email: (r[0] || "").trim().toLowerCase(), nome: (r[1] || "").trim(), cargo: (r[2] || "").trim() }))
      .filter((u) => u.email.includes("@"));
  } catch {
    return null;
  }
}

export async function gravarUsuario(p: { op: "incluir" | "editar" | "remover"; email: string; nome?: string; cargo?: string }) {
  return chamar<{ ok?: boolean; erro?: string }>({ acao: "acesso", ...p });
}
