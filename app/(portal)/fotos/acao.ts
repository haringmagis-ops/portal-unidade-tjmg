"use server";
import { revalidatePath, revalidateTag } from "next/cache";
import { requireUser } from "@/lib/user";
import { ehVisitante, perfil } from "@/lib/papel";
import { gravarFoto } from "@/lib/fotos";

export type EstadoFoto = { ok?: boolean; erro?: string; situacao?: string; vez?: number };

function revalidar() {
  revalidateTag("fotos", "max");
  for (const p of ["/", "/fotos", "/magistrado"]) revalidatePath(p);
}

export async function enviarFoto(d: { base64: string; tipo: string; legenda: string }): Promise<EstadoFoto> {
  const user = await requireUser();
  if (await ehVisitante(user)) return { erro: "Juiz visitante tem acesso somente de leitura." };
  const eu = await perfil(user);
  if (!/^image\/(jpeg|png|webp)$/.test(d.tipo)) return { erro: "Envie uma imagem JPG, PNG ou WebP." };
  if (!d.base64 || d.base64.length > 1_400_000) return { erro: "A foto ficou grande demais. Tente outra." };
  const legenda = String(d.legenda || "").trim().slice(0, 140);
  const r = await gravarFoto({ op: "enviar", por: eu.nome, email: user.email, base64: d.base64, tipo: d.tipo, legenda, publicar: eu.publicaDireto });
  if (r.ok) revalidar();
  return { ...r, vez: Date.now() };
}

export async function decidirFoto(id: string, op: "aprovar" | "recusar" | "remover"): Promise<EstadoFoto> {
  const user = await requireUser();
  const eu = await perfil(user);
  if (!eu.magistrado && !(op === "remover" && eu.publicaDireto)) return { erro: "Só o juiz pode decidir sobre as fotos." };
  const r = await gravarFoto({ op, id, por: eu.nome, email: user.email });
  if (r.ok) revalidar();
  return { ...r, vez: Date.now() };
}
