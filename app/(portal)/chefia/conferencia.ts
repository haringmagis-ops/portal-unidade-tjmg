"use server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/user";
import { perfil } from "@/lib/papel";
import { demoMode } from "@/lib/config";
import { entrarNaFila } from "@/lib/formulario";
import { listarConferencia, marcarConferencia } from "@/lib/conferencia";
import { hm } from "@/lib/datas";

export type EstadoConf = { ok?: boolean; erro?: string; msg?: string };

const t = (f: FormData, k: string, max = 300) => String(f.get(k) || "").trim().slice(0, max);

async function quem() {
  const u = await requireUser();
  const eu = await perfil(u);
  return eu.chefia || eu.magistrado ? eu : null;
}

/** Conferido: envia o pedido ao formulário de assinaturas (entra na fila do juiz) e marca na aba Conferência. */
export async function conferirPedido(_: EstadoConf, f: FormData): Promise<EstadoConf> {
  const eu = await quem();
  if (!eu) return { erro: "Só a chefia da secretaria confere os pedidos." };
  const id = t(f, "id", 40);
  if (demoMode) return { ok: true, msg: "Conferido e enviado à fila do juiz (demonstração)." };
  const p = (await listarConferencia())?.find((x) => x.id === id);
  if (!p) return { erro: "Pedido não encontrado. Recarregue a página." };
  if (p.situacao !== "aguardando") return { erro: "Este pedido já foi tratado." };
  const marca = `Conferido por ${eu.nome.split(" ")[0]} às ${hm(new Date())}`;
  const erro = await entrarNaFila({
    nome: p.nome,
    sistema: p.sistema,
    sistemaOutro: p.sistemaOutro,
    processo: p.processo,
    ato: p.ato,
    atoOutro: p.atoOutro,
    urgencia: p.urgencia,
    obs: p.obs ? `${marca}. ${p.obs}` : marca,
    email: p.email,
  });
  if (erro) return { erro };
  const r = await marcarConferencia({ id, situacao: "conferido", por: eu.nome });
  if (!r || r.erro) return { erro: "O pedido já entrou na fila do juiz, mas não foi possível marcá-lo como conferido. Avise o gabinete." };
  revalidatePath("/chefia");
  revalidatePath("/assinaturas");
  return { ok: true, msg: "Conferido e enviado à fila do juiz." };
}

/** Devolve ao servidor com o motivo (ele recebe por e-mail). */
export async function devolverPedido(_: EstadoConf, f: FormData): Promise<EstadoConf> {
  const eu = await quem();
  if (!eu) return { erro: "Só a chefia da secretaria devolve os pedidos." };
  const id = t(f, "id", 40);
  const motivo = t(f, "motivo", 500);
  if (!motivo) return { erro: "Diga o que precisa ser corrigido." };
  if (demoMode) return { ok: true, msg: "Devolvido ao servidor (demonstração)." };
  const r = await marcarConferencia({ id, situacao: "devolvido", por: eu.nome, motivo });
  if (!r) return { erro: "Não foi possível falar com a planilha agora. Tente de novo." };
  if (r.erro) return { erro: r.erro };
  revalidatePath("/chefia");
  revalidatePath("/assinaturas");
  return { ok: true, msg: "Devolvido. O servidor recebe o motivo por e-mail." };
}
