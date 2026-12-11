"use server";
import { config, demoMode } from "@/lib/config";
import { entrarNaFila, lerFormulario } from "@/lib/formulario";
import { requireUser } from "@/lib/user";
import { incluirConferencia } from "@/lib/conferencia";
import { ehVisitante } from "@/lib/papel";

export type Estado = {
  ok?: boolean;
  erro?: string;
  campos?: Record<string, string>;
  resumo?: { processo: string; ato: string; urgencia: string; sistema: string; conferencia?: boolean };
};

const txt = (f: FormData, k: string) => String(f.get(k) || "").trim().slice(0, 500);

export async function enviarPedido(_: Estado, f: FormData): Promise<Estado> {
  const user = await requireUser();
  if (await ehVisitante(user)) return { erro: "Juiz visitante tem acesso somente de leitura." };
  const campos = {
    destino: txt(f, "destino") === "conferencia" ? "conferencia" : "juiz",
    nome: txt(f, "nome"),
    sistema: txt(f, "sistema"),
    sistemaOutro: txt(f, "sistemaOutro"),
    processo: txt(f, "processo"),
    ato: txt(f, "ato"),
    atoOutro: txt(f, "atoOutro"),
    urgencia: txt(f, "urgencia"),
    obs: txt(f, "obs"),
  };
  const falta: string[] = [];
  if (!campos.nome) falta.push("seu nome");
  if (!campos.sistema || (campos.sistema === "__outro__" && !campos.sistemaOutro)) falta.push("o sistema");
  if (!campos.processo) falta.push("o número do processo");
  if (!campos.ato || (campos.ato === "__outro__" && !campos.atoOutro)) falta.push("o tipo de ato");
  if (!campos.urgencia) falta.push("a urgência");
  if (falta.length) return { erro: `Falta preencher ${falta.join(", ").replace(/, ([^,]*)$/, " e $1")}.`, campos };

  const resumo = {
    processo: campos.processo,
    ato: campos.ato === "__outro__" ? campos.atoOutro : campos.ato,
    sistema: campos.sistema === "__outro__" ? campos.sistemaOutro : campos.sistema,
    urgencia: campos.urgencia,
    conferencia: campos.destino === "conferencia",
  };
  if (demoMode) return { ok: true, resumo };

  if (config.formUrl) {
    const est = await lerFormulario();
    if (!est) return { erro: "Não foi possível falar com o formulário do Google agora. Tente de novo em instantes ou use o link do formulário abaixo.", campos };
    const valido = (q: { opcoes: string[]; outro: boolean } | undefined, v: string) =>
      !q || q.opcoes.includes(v) || (v === "__outro__" && q.outro);
    if (!valido(est.sistema, campos.sistema) || !valido(est.ato, campos.ato) || !valido(est.urgencia, campos.urgencia)) {
      return { erro: "O formulário do Google mudou. Recarregue a página e tente de novo.", campos };
    }
  }
  if (campos.destino === "conferencia") {
    const r = await incluirConferencia({
      urgencia: campos.urgencia,
      sistema: campos.sistema,
      sistemaOutro: campos.sistemaOutro,
      processo: campos.processo,
      ato: campos.ato,
      atoOutro: campos.atoOutro,
      nome: campos.nome,
      obs: campos.obs,
      email: user.email.toLowerCase(),
    });
    if (!r || r.erro) return { erro: r?.erro || "Não foi possível enviar para conferência agora. Tente de novo em instantes.", campos };
    return { ok: true, resumo };
  }
  const erro = await entrarNaFila({ ...campos, email: user.email.toLowerCase() });
  if (erro) return { erro, campos };
  return { ok: true, resumo };
}
