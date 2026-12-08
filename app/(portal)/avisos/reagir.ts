"use server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/user";
import { perfil } from "@/lib/papel";
import { alternarReacao, EMOJIS, type Emoji } from "@/lib/reacoes";

export async function reagirAviso(aviso: string, emoji: string): Promise<{ ok?: boolean; erro?: string }> {
  const u = await requireUser();
  if (!aviso || !(emoji in EMOJIS)) return { erro: "Reação inválida." };
  const eu = await perfil(u);
  const r = await alternarReacao({ aviso: aviso.slice(0, 40), emoji: emoji as Emoji, nome: eu.nome, email: u.email.toLowerCase() });
  if (!r.ok) return { erro: r.erro || "Não foi possível registrar." };
  revalidatePath("/");
  revalidatePath("/magistrado");
  return { ok: true };
}
