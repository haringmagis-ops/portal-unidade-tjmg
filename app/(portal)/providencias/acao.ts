"use server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/user";
import { perfil } from "@/lib/papel";
import { nomesEquipe } from "@/lib/tarefas";
import { getProvidencias, gravarProvidencia, ORIGENS, SITUACOES_PROV, type SituacaoProv } from "@/lib/providencias";

export type EstadoProv = { ok?: boolean; erro?: string; vez?: number; avisado?: number };

const t = (f: FormData, k: string, max = 300) => String(f.get(k) || "").trim().slice(0, max);

function revalidar() {
  for (const p of ["/providencias", "/", "/magistrado", "/chefia"]) revalidatePath(p);
}

/** Quem pediu (ou o juiz) pode conferir, reabrir, finalizar, cancelar e editar. */
function podeConferir(eu: { nome: string; magistrado: boolean; chefia: boolean }, p: { por: string }) {
  return eu.magistrado || (eu.chefia && p.por === eu.nome);
}

function lerCampos(f: FormData) {
  return {
    para: t(f, "para", 120),
    processo: t(f, "processo", 40),
    origem: t(f, "origem", 40),
    descricao: t(f, "descricao", 2000),
    prazo: t(f, "prazo", 10),
    urgente: t(f, "urgente") === "1",
  };
}

async function validar(d: ReturnType<typeof lerCampos>) {
  if (!d.para) return "Escolha para quem é a providência.";
  if (!(await nomesEquipe()).includes(d.para)) return "Colaborador não encontrado na equipe.";
  if (!d.descricao) return "Descreva a providência.";
  if (d.origem && !(ORIGENS as readonly string[]).includes(d.origem)) return "Origem inválida.";
  if (d.prazo && !/^\d{4}-\d{2}-\d{2}$/.test(d.prazo)) return "Prazo inválido.";
  return "";
}

/** O juiz ou a chefia da secretaria pedem (ou editam) uma providência. */
export async function pedirProvidencia(antes: EstadoProv, f: FormData): Promise<EstadoProv> {
  const u = await requireUser();
  const eu = await perfil(u);
  if (!eu.magistrado && !eu.chefia) return { erro: "Só o juiz e a chefia da secretaria podem pedir providências." };
  const d = lerCampos(f);
  const erro = await validar(d);
  if (erro) return { erro };
  const id = t(f, "id", 40);
  if (id) {
    const atual = (await getProvidencias()).find((p) => p.id === id);
    if (!atual) return { erro: "Providência não encontrada. Recarregue a página." };
    if (!podeConferir(eu, atual)) return { erro: "Só quem pediu (ou o juiz) pode editar." };
    const mudou: string[] = [];
    if (atual.para !== d.para) mudou.push(`destinatário: ${atual.para} → ${d.para}`);
    if (atual.descricao !== d.descricao) mudou.push("texto");
    if ((atual.processo || "") !== d.processo) mudou.push("processo");
    if ((atual.prazo || "") !== d.prazo) mudou.push("prazo");
    if (atual.urgente !== d.urgente) mudou.push(d.urgente ? "marcada urgente" : "urgência retirada");
    if ((atual.origem || "") !== d.origem) mudou.push("origem");
    if (!mudou.length) return { erro: "Nada foi alterado." };
    const r = await gravarProvidencia("editar", { id, ...d, nota: "Alterado: " + mudou.join(", "), anterior: atual.para, por: eu.nome });
    if (!r.ok) return { erro: r.erro || "Não foi possível salvar." };
    revalidar();
    return { ok: true, vez: (antes.vez || 0) + 1, avisado: r.avisado };
  }
  const r = await gravarProvidencia("criar", { ...d, por: eu.nome });
  if (!r.ok) return { erro: r.erro || "Não foi possível salvar." };
  revalidar();
  return { ok: true, vez: (antes.vez || 0) + 1, avisado: r.avisado };
}

/**
 * Colaborador: em andamento, cumprida (vai para a conferência do juiz).
 * Juiz: reabrir para ajuste (com observação), finalizar, cancelar.
 */
export async function mudarProvidencia(antes: EstadoProv, f: FormData): Promise<EstadoProv> {
  const u = await requireUser();
  const eu = await perfil(u);
  const id = t(f, "id", 40);
  const situacao = t(f, "situacao") as SituacaoProv;
  const nota = t(f, "nota", 1000);
  if (!(situacao in SITUACOES_PROV)) return { erro: "Situação inválida." };
  const atual = (await getProvidencias()).find((p) => p.id === id);
  if (!atual) return { erro: "Providência não encontrada. Recarregue a página." };
  const minha = atual.para === eu.nome;
  const doServidor: SituacaoProv[] = ["andamento", "cumprida"];
  const doJuiz: SituacaoProv[] = ["ajuste", "finalizada", "cancelada"];
  if (doServidor.includes(situacao)) {
    if (!minha && !podeConferir(eu, atual)) return { erro: "Esta providência é de outra pessoa." };
    if (!["pendente", "andamento", "ajuste"].includes(atual.situacao)) return { erro: "Esta providência já foi cumprida ou encerrada." };
  } else if (doJuiz.includes(situacao)) {
    if (!podeConferir(eu, atual)) return { erro: "Só quem pediu (ou o juiz) pode reabrir, finalizar ou cancelar." };
    if (situacao === "ajuste" && !nota) return { erro: "Diga o que precisa ser ajustado." };
  } else {
    return { erro: "Ação inválida." };
  }
  const r = await gravarProvidencia("situacao", { id, situacao, nota: nota || undefined, por: eu.nome });
  if (!r.ok) return { erro: r.erro || "Não foi possível salvar." };
  revalidar();
  return { ok: true, vez: (antes.vez || 0) + 1 };
}
