"use server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/user";
import { ehVisitante, ehAdmin, perfil } from "@/lib/papel";
import { ymd } from "@/lib/datas";
import {
  decidirParabens,
  definirModo,
  deHoje,
  enviarParabens,
  getAniversariantes,
  marcarAniversariante,
  MAX_MSG,
  recebeFaixa,
  type Modo,
} from "@/lib/aniversarios";

type R = { ok?: boolean; erro?: string; situacao?: string };

function atualizar() {
  revalidatePath("/");
  revalidatePath("/magistrado/aniversarios");
}

/** Colega manda parabéns. O e-mail de quem faz aniversário nunca passa pelo navegador: é lido aqui. */
export async function darParabens(linha: number, texto: string): Promise<R> {
  const u = await requireUser();
  if (await ehVisitante(u)) return { erro: "Juiz visitante tem acesso somente de leitura." };
  const hoje = ymd();
  const a = deHoje(await getAniversariantes(0), hoje).find((x) => x.linha === Number(linha));
  if (!a || !recebeFaixa(a)) return { erro: "Este aniversário não está disponível hoje." };
  if (a.email === u.email.toLowerCase()) return { erro: "Não dá para mandar parabéns para você mesmo." };
  const eu = await perfil(u);
  const r = await enviarParabens({
    para: a.email,
    paraNome: a.nome,
    dia: hoje,
    de: eu.nome,
    deEmail: u.email.toLowerCase(),
    texto: String(texto || "").replace(/\s+/g, " ").trim().slice(0, MAX_MSG),
  });
  if (!r.ok) return { erro: r.erro || "Não foi possível enviar." };
  atualizar();
  return { ok: true, situacao: r.situacao };
}

async function admin() {
  const u = await requireUser();
  if (!ehAdmin(u)) return null;
  return (await perfil(u)).nome;
}

export async function decidirMensagem(id: string, situacao: "visivel" | "vetada"): Promise<R> {
  const por = await admin();
  if (!por) return { erro: "Só o administrador decide as mensagens." };
  const r = await decidirParabens(String(id).slice(0, 20), situacao === "vetada" ? "vetada" : "visivel", por);
  if (r.ok) atualizar();
  return r.ok ? { ok: true } : { erro: r.erro || "Não foi possível registrar." };
}

export async function marcar(op: "confirmar" | "aprovarTexto", linha: number, nome: string, valor: boolean): Promise<R> {
  const por = await admin();
  if (!por) return { erro: "Só o administrador confirma aniversariantes." };
  const r = await marcarAniversariante(op === "aprovarTexto" ? "aprovarTexto" : "confirmar", Number(linha), String(nome), Boolean(valor), por);
  if (r.ok) atualizar();
  return r.ok ? { ok: true } : { erro: r.erro || "Não foi possível registrar." };
}

export async function mudarModo(modo: Modo): Promise<R> {
  if (!(await admin())) return { erro: "Só o administrador muda a moderação." };
  const r = await definirModo(modo === "aprovar" ? "aprovar" : "na hora");
  if (r.ok) atualizar();
  return r.ok ? { ok: true } : { erro: r.erro || "Não foi possível registrar." };
}
