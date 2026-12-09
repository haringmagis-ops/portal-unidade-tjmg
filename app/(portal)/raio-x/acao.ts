"use server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/user";
import { perfil } from "@/lib/papel";
import { chamar } from "@/lib/despachos";
import { ymd } from "@/lib/datas";
import { conferir } from "@/lib/raiox-modelo";
import { itensDe, rodadaAtual, visaoDe } from "@/lib/raiox";
import { nomesEquipe } from "@/lib/tarefas";

export type EstadoEnvio = { ok?: boolean; erro?: string };

const LIMITE = 4 * 1024 * 1024;

/** Publica a rodada: só o juiz (administrador) e a Chefe de Secretaria. O servidor confere de novo antes de gravar. */
export async function publicarRodada(texto: string): Promise<EstadoEnvio> {
  const u = await requireUser();
  const v = await visaoDe(u);
  if (!v?.podeEnviar) return { erro: "Só o juiz e a Chefe de Secretaria podem enviar a rodada." };
  if (typeof texto !== "string" || !texto.trim()) return { erro: "Arquivo vazio." };
  if (texto.length > LIMITE) return { erro: "Arquivo grande demais (mais de 4 MB)." };
  const c = conferir(texto, null, ymd());
  if (c.erro || !c.resumo) return { erro: c.checagens.find((x) => x.tipo === "erro")?.texto || "Arquivo recusado." };
  const eu = await perfil(u);
  const r = await chamar<{ ok?: boolean; erro?: string }>({
    acao: "raiox", op: "publicar", json: texto, por: eu.nome,
    dataCorte: c.resumo.dataCorte || "", validoAte: c.resumo.validoAte || "", versao: c.resumo.versao,
    frentes: c.resumo.frentes, itens: c.resumo.itens,
  });
  if (!r?.ok) return { erro: r?.erro || "Não foi possível gravar a rodada agora. Tente de novo em alguns minutos." };
  revalidatePath("/raio-x");
  return { ok: true };
}

/** Marca ou desmarca um item como feito (só itens que a pessoa vê). */
export async function marcarFeito(rodada: string, chave: string, feito: boolean): Promise<EstadoEnvio> {
  const u = await requireUser();
  const [v, atual] = await Promise.all([visaoDe(u), rodadaAtual()]);
  if (!v) return { erro: "O Raio-X é restrito aos juízes, ao assessor do juiz e à Chefe de Secretaria." };
  if (!atual || atual.rodada.id !== rodada) return { erro: "A rodada mudou. Recarregue a página." };
  if (!itensDe(v, atual.modelo.itens).some((i) => i.k === chave)) return { erro: "Item não encontrado." };
  const eu = await perfil(u);
  const r = await chamar<{ ok?: boolean; erro?: string }>({ acao: "raiox", op: "feito", rodada, chave, feito, por: eu.nome });
  if (!r?.ok) return { erro: r?.erro || "Não foi possível gravar agora." };
  return { ok: true };
}

export type EstadoAtrib = { ok?: boolean; erro?: string; criadas?: number; avisado?: number };

/** Atribui processos a um servidor: uma providência por processo (origem "Raio-X da comarca") e um só e-mail. Só os juízes e a Chefe de Secretaria. */
export async function atribuirProcessos(rodada: string, chaves: string[], para: string, prazo: string, urgente: boolean, obs: string): Promise<EstadoAtrib> {
  const u = await requireUser();
  const [v, atual, equipe] = await Promise.all([visaoDe(u), rodadaAtual(), nomesEquipe()]);
  if (!v?.podeProvidencia) return { erro: "Só os juízes e a Chefe de Secretaria atribuem processos." };
  if (!atual || atual.rodada.id !== rodada) return { erro: "A rodada mudou. Recarregue a página." };
  if (!equipe.includes(para)) return { erro: "Servidor não encontrado na equipe." };
  if (!Array.isArray(chaves) || !chaves.length || chaves.length > 300) return { erro: "Selecione de 1 a 300 processos." };
  if (prazo && !/^\d{4}-\d\d-\d\d$/.test(prazo)) return { erro: "Prazo inválido." };
  const fr = new Map(atual.modelo.frentes.map((f) => [f.id, f.t]));
  const quer = new Set(chaves);
  const its = atual.modelo.itens.filter((i) => quer.has(i.k));
  if (!its.length) return { erro: "Processos não encontrados nesta rodada." };
  const grupos = new Map<string, typeof its>();
  for (const i of its) { const g = i.n || i.k; grupos.set(g, [...(grupos.get(g) || []), i]); }
  const limpa = (t: string) => t.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
  const nota = String(obs || "").slice(0, 200);
  const itens = [...grupos.entries()].map(([g, l]) => ({
    processo: l[0].n || "",
    chaves: l.map((i) => i.k),
    descricao: l.map((i) => limpa(`${fr.get(i.fr) || i.fr}: ${i.fazer || "conferir"}.${i.destaque ? ` ${i.destaque}.` : ""} Situação: ${i.situacao}${i.detalhe ? ` (${i.detalhe})` : ""}. Onde está: ${i.fila || "—"}.${i.n ? "" : ` ${g}`}`)).join("\n") + (nota ? `\nObservação: ${nota}` : ""),
  }));
  const eu = await perfil(u);
  const r = await chamar<EstadoAtrib>({ acao: "raiox", op: "atribuir", rodada, itens, para, prazo: prazo || "", urgente: !!urgente, obs: nota, por: eu.nome });
  if (!r?.ok) return { erro: r?.erro || "Não foi possível criar as providências agora." };
  revalidatePath("/providencias");
  return { ok: true, criadas: r.criadas, avisado: r.avisado };
}
