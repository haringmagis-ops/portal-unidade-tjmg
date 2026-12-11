"use server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/user";
import { nomeCadastrado } from "@/lib/acessos";
import { registrarMovimento, SETORES, SITUACOES, type Situacao } from "@/lib/tarefas";
import { ehVisitante } from "@/lib/papel";

export type EstadoTarefa = { ok?: boolean; erro?: string; vez?: number };

const t = (f: FormData, k: string, max = 200) => String(f.get(k) || "").trim().slice(0, max);

export async function moverTarefa(antes: EstadoTarefa, f: FormData): Promise<EstadoTarefa> {
  const u = await requireUser();
  if (await ehVisitante(u)) return { erro: "Juiz visitante tem acesso somente de leitura." };
  const eu = (await nomeCadastrado(u.email)) || u.name;
  const chave = t(f, "chave", 300);
  if (!chave) return { erro: "Processo não identificado." };

  const atalho = t(f, "atalho");
  let setor = t(f, "setor");
  let responsavel = t(f, "responsavel");
  let situacao = t(f, "situacao") as Situacao;

  if (atalho === "assumir") { responsavel = eu; if (situacao !== "finalizado") situacao = "andamento"; }
  if (atalho === "finalizar") { situacao = "finalizado"; if (!responsavel) responsavel = eu; }
  if (atalho === "reabrir") situacao = responsavel ? "andamento" : "pendente";

  if (setor && !(SETORES as readonly string[]).includes(setor)) return { erro: "Setor inválido." };
  if (!(situacao in SITUACOES)) situacao = "pendente";
  if (situacao !== "pendente" && !responsavel) return { erro: "Escolha o servidor responsável." };

  const r = await registrarMovimento({
    chave,
    mes: t(f, "mes", 7),
    processo: t(f, "processo", 40),
    setor,
    responsavel,
    situacao,
    por: eu,
  });
  if (!r.ok) return { erro: r.erro || "Não foi possível salvar." };
  revalidatePath("/prioridades");
  revalidatePath("/prioridades/historico");
  return { ok: true, vez: (antes.vez || 0) + 1 };
}
