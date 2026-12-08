"use server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/user";
import { chamar } from "@/lib/despachos";
import { CAMPOS } from "@/lib/numeros";
import { demoMode } from "@/lib/config";

export type EstadoNumeros = { ok?: boolean; erro?: string; mes?: string; atualizado?: boolean };

export async function registrarNumeros(_: EstadoNumeros, f: FormData): Promise<EstadoNumeros> {
  await requireUser();
  const mes = String(f.get("mes") || "").trim();
  if (!/^\d{4}-\d{2}$/.test(mes)) return { erro: "Informe o mês no formato aaaa-mm." };
  const p: Record<string, string | number> = { acao: "numeros", mes };
  for (const c of CAMPOS) {
    const v = Number(String(f.get(c) || "").replace(/\./g, "").trim());
    if (!Number.isFinite(v) || v < 0 || String(f.get(c) || "").trim() === "") return { erro: "Preencha todos os números (só algarismos)." };
    p[c] = v;
  }
  if (demoMode) return { ok: true, mes };
  const r = await chamar<{ ok?: boolean; erro?: string; atualizado?: boolean }>(p);
  if (!r?.ok) return { erro: r?.erro || "Não foi possível gravar agora." };
  revalidatePath("/numeros");
  revalidatePath("/");
  return { ok: true, mes, atualizado: r.atualizado };
}
