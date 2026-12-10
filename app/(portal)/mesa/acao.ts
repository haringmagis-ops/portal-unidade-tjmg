"use server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/user";
import { gravarNota } from "@/lib/notas";

export type EstadoNota = { ok?: boolean; erro?: string; vez?: number };

/** Notas pessoais da Minha mesa: cada um só mexe nas próprias (o e-mail vem da sessão). */
export async function mudarNota(_prev: EstadoNota, f: FormData): Promise<EstadoNota> {
  const u = await requireUser();
  const op = String(f.get("op") || "");
  if (op !== "criar" && op !== "alternar" && op !== "apagar") return { erro: "Operação inválida.", vez: Date.now() };
  const r = await gravarNota(op, u.email, {
    id: String(f.get("id") || "").trim().slice(0, 20) || undefined,
    texto: String(f.get("texto") || "").trim().slice(0, 500) || undefined,
    prazo: String(f.get("prazo") || "").trim().slice(0, 10) || undefined,
  });
  if (r.ok) revalidatePath("/mesa");
  return { ...r, vez: Date.now() };
}
