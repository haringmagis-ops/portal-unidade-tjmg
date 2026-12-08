"use server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/user";
import { ehAdmin } from "@/lib/papel";
import { demoMode } from "@/lib/config";
import { gravarUsuario } from "@/lib/usuarios";

export type EstadoUsuario = { ok?: boolean; erro?: string; msg?: string };

const t = (f: FormData, k: string, max = 150) => String(f.get(k) || "").trim().slice(0, max);
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export async function salvarUsuario(_: EstadoUsuario, f: FormData): Promise<EstadoUsuario> {
  const u = await requireUser();
  if (!ehAdmin(u)) return { erro: "Só o administrador do portal pode cadastrar usuários." };
  const op = t(f, "op", 10) === "editar" ? "editar" : "incluir";
  const email = t(f, "email", 120).toLowerCase();
  const nome = t(f, "nome");
  const cargo = t(f, "cargo", 80);
  if (!nome || !EMAIL.test(email)) return { erro: !nome ? "Informe o nome." : "Informe um e-mail válido." };
  if (demoMode) return { ok: true, msg: `${nome} ${op === "editar" ? "atualizado" : "incluído"} (demonstração).` };
  const r = await gravarUsuario({ op, email, nome, cargo });
  if (!r) return { erro: "Não foi possível falar com a planilha agora. Tente de novo em instantes." };
  if (r.erro) return { erro: r.erro };
  revalidatePath("/usuarios");
  return { ok: true, msg: op === "editar" ? `Dados de ${nome} atualizados.` : `${nome} incluído. O acesso vale em até 2 minutos.` };
}

export async function removerUsuario(_: EstadoUsuario, f: FormData): Promise<EstadoUsuario> {
  const u = await requireUser();
  if (!ehAdmin(u)) return { erro: "Só o administrador do portal pode remover usuários." };
  const email = t(f, "email", 120).toLowerCase();
  if (!EMAIL.test(email)) return { erro: "Usuário não identificado." };
  if (email === u.email.toLowerCase()) return { erro: "Você não pode remover o seu próprio acesso." };
  if (demoMode) return { ok: true };
  const r = await gravarUsuario({ op: "remover", email });
  if (!r) return { erro: "Não foi possível falar com a planilha agora. Tente de novo em instantes." };
  if (r.erro) return { erro: r.erro };
  revalidatePath("/usuarios");
  return { ok: true };
}
