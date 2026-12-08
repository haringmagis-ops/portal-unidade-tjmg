"use server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/user";
import { ehAdmin, perfil } from "@/lib/papel";
import { gravarAdvogado, PERFIS, removerFicha, salvarFicha, getFichas, type CamposFicha } from "@/lib/pessoas";

export type Estado = { ok?: boolean; erro?: string; msg?: string };

const t = (f: FormData, k: string, max = 200) => String(f.get(k) || "").trim().slice(0, max);
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function atualizar() {
  for (const p of ["/pessoas", "/usuarios", "/equipe", "/", "/magistrado/aniversarios"]) revalidatePath(p);
}

async function admin() {
  const u = await requireUser();
  if (!ehAdmin(u)) return null;
  return { u, nome: (await perfil(u)).nome };
}

export async function salvarPessoa(_: Estado, f: FormData): Promise<Estado> {
  const a = await admin();
  if (!a) return { erro: "Só o administrador do portal edita as fichas." };
  const id = t(f, "id", 20);
  const email = t(f, "email", 120).toLowerCase();
  const perfilAcesso = t(f, "perfil", 40);
  const dia = t(f, "dia", 2);
  const mes = t(f, "mes", 2);
  if (!t(f, "nome")) return { erro: "Informe o nome." };
  if (email && !EMAIL.test(email)) return { erro: "E-mail inválido." };
  if (perfilAcesso && !PERFIS.includes(perfilAcesso)) return { erro: "Perfil de acesso inválido." };
  if (perfilAcesso && !email) return { erro: "Para entrar no portal, informe o e-mail da conta Google." };
  if ((dia || mes) && !(Number(dia) >= 1 && Number(dia) <= 31 && Number(mes) >= 1 && Number(mes) <= 12)) return { erro: "Aniversário inválido: use dia de 1 a 31 e mês de 1 a 12." };
  // Não deixar o administrador tirar o próprio acesso por engano.
  const meu = a.u.email.toLowerCase();
  if (id) {
    const atual = (await getFichas(0)).find((x) => x.id === id);
    if (atual?.email === meu && (email !== meu || !perfilAcesso)) return { erro: "Você não pode tirar o seu próprio acesso nem trocar o seu e-mail por aqui." };
  }
  const lista = (k: string) => t(f, k, 1500).split(/\n+/).map((x) => x.trim()).filter(Boolean).join("; ");
  const campos: CamposFicha = {
    setor: t(f, "setor", 60), subsetor: t(f, "subsetor", 80), nome: t(f, "nome", 150), cargo: t(f, "cargo", 100),
    vinculo: t(f, "vinculo", 60), coordena: f.get("coordena") ? "sim" : "", atribuicoes: lista("atribuicoes"),
    ramal: t(f, "ramal", 30), email, whatsapp: t(f, "whatsapp", 30), foto: t(f, "foto", 300), ordem: t(f, "ordem", 6),
    apelido: t(f, "apelido", 60), dia, mes, ausencia: lista("ausencia"), perfil: perfilAcesso,
    naoExibir: f.get("naoExibir") ? "sim" : "", msg: t(f, "msg", 400), obs: t(f, "obs", 500),
    confirmar: Boolean(f.get("confirmar")) && Boolean(email),
  };
  const r = await salvarFicha(id, campos, a.nome);
  if (!r.ok) return { erro: r.erro || "Não foi possível salvar." };
  atualizar();
  return { ok: true, msg: id ? `Ficha de ${campos.nome} atualizada.` : `${campos.nome} incluído(a).${perfilAcesso ? " O acesso vale em até 2 minutos." : ""}` };
}

export async function removerPessoa(_: Estado, f: FormData): Promise<Estado> {
  const a = await admin();
  if (!a) return { erro: "Só o administrador do portal remove pessoas." };
  const id = t(f, "id", 20);
  const atual = (await getFichas(0)).find((x) => x.id === id);
  if (!atual) return { erro: "Pessoa não encontrada. Recarregue a página." };
  if (atual.email === a.u.email.toLowerCase()) return { erro: "Você não pode remover a sua própria ficha." };
  const r = await removerFicha(id);
  if (!r.ok) return { erro: r.erro || "Não foi possível remover." };
  atualizar();
  return { ok: true, msg: `${atual.nome} removido(a).` };
}

export async function salvarAdvogado(_: Estado, f: FormData): Promise<Estado> {
  if (!(await admin())) return { erro: "Só o administrador do portal cadastra advogados." };
  const op = t(f, "op", 10) === "editar" ? "editar" : "incluir";
  const email = t(f, "email", 120).toLowerCase();
  const nome = t(f, "nome", 150);
  const numero = t(f, "oab", 20).replace(/[^\dA-Za-z.\-/]/g, "");
  const uf = t(f, "uf", 2).toUpperCase() || "MG";
  if (!nome) return { erro: "Informe o nome." };
  if (!EMAIL.test(email)) return { erro: "Informe o e-mail da conta Google do advogado." };
  if (!numero) return { erro: "Informe o número da OAB." };
  const oab = /\//.test(numero) ? numero : `${numero}/${uf}`;
  const r = await gravarAdvogado({ op, email, emailAntigo: t(f, "emailAntigo", 120).toLowerCase() || email, nome, oab });
  if (!r.ok) return { erro: r.erro || "Não foi possível salvar." };
  revalidatePath("/pessoas");
  return { ok: true, msg: op === "editar" ? `Cadastro de ${nome} atualizado.` : `${nome} cadastrado(a). Já pode entrar na área da advocacia.` };
}

export async function removerAdvogado(_: Estado, f: FormData): Promise<Estado> {
  if (!(await admin())) return { erro: "Só o administrador do portal remove advogados." };
  const email = t(f, "email", 120).toLowerCase();
  if (!EMAIL.test(email)) return { erro: "Advogado não identificado." };
  const r = await gravarAdvogado({ op: "remover", email });
  if (!r.ok) return { erro: r.erro || "Não foi possível remover." };
  revalidatePath("/pessoas");
  return { ok: true };
}
