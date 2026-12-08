import "server-only";
import { config, demoMode, googleConfigured } from "./config";
import { readSheet } from "./google";
import { chamar } from "./despachos";

/**
 * Pedidos de assinatura que passam antes pela conferência da Chefe de Secretaria.
 * Aba "Conferência" da planilha do mural. Conferido, o pedido é enviado ao formulário
 * de assinaturas e entra na fila do juiz (com os avisos por e-mail de sempre).
 */
export type PedidoConferencia = {
  id: string;
  recebido: string;
  urgencia: string;
  sistema: string;
  sistemaOutro: string;
  processo: string;
  ato: string;
  atoOutro: string;
  nome: string;
  obs: string;
  email: string;
  situacao: "aguardando" | "conferido" | "devolvido";
  por: string;
  em: string;
  motivo: string;
};

const SIT = ["aguardando", "conferido", "devolvido"] as const;

export const rotuloSistema = (p: PedidoConferencia) => (p.sistema === "__outro__" ? p.sistemaOutro : p.sistema);
export const rotuloAto = (p: PedidoConferencia) => (p.ato === "__outro__" ? p.atoOutro : p.ato);
export const rotuloUrgencia = (u: string) => u.replace(/^[^\p{L}\p{N}]+/u, "").trim();

export async function listarConferencia(): Promise<PedidoConferencia[] | null> {
  if (!googleConfigured || !config.sheetMuralId) return demoMode ? exemplo() : [];
  try {
    const rows = await readSheet(config.sheetMuralId, "'Conferência'!A2:O1000", 0);
    return rows
      .filter((r) => (r[0] || "").trim())
      .map((r) => ({
        id: (r[0] || "").trim(),
        recebido: r[1] || "",
        urgencia: r[2] || "",
        sistema: r[3] || "",
        sistemaOutro: r[4] || "",
        processo: r[5] || "",
        ato: r[6] || "",
        atoOutro: r[7] || "",
        nome: r[8] || "",
        obs: r[9] || "",
        email: (r[10] || "").trim().toLowerCase(),
        situacao: ((SIT as readonly string[]).includes(r[11]) ? r[11] : "aguardando") as PedidoConferencia["situacao"],
        por: r[12] || "",
        em: r[13] || "",
        motivo: r[14] || "",
      }));
  } catch {
    // aba ainda não criada: nada em conferência
    return [];
  }
}

export const aguardando = (l: PedidoConferencia[] | null) => (l || []).filter((p) => p.situacao === "aguardando");

export async function incluirConferencia(p: Omit<PedidoConferencia, "id" | "recebido" | "situacao" | "por" | "em" | "motivo">) {
  return chamar<{ ok?: boolean; erro?: string; id?: string }>({ acao: "conferencia", op: "incluir", ...p });
}

export async function marcarConferencia(p: { id: string; situacao: "conferido" | "devolvido"; por: string; motivo?: string }) {
  return chamar<{ ok?: boolean; erro?: string }>({ acao: "conferencia", op: "marcar", ...p });
}

function exemplo(): PedidoConferencia[] {
  const base = { sistemaOutro: "", atoOutro: "", email: "servidor@exemplo.com", situacao: "aguardando" as const, por: "", em: "", motivo: "" };
  return [
    { ...base, id: "c1", recebido: "07/12/2026 13:40", urgencia: "🟠 Prazo vence hoje", sistema: "eproc", processo: "5002481-17.2025.8.13.0000", ato: "Mandado", nome: "Servidora A (exemplo)", obs: "Conferir valores da penhora." },
    { ...base, id: "c2", recebido: "07/12/2026 12:50", urgencia: "Normal", sistema: "PJe", processo: "5001207-55.2024.8.13.0000", ato: "Ofício", nome: "Servidor C (exemplo)", obs: "" },
  ];
}
