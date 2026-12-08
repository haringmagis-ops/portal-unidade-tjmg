"use server";
import { authConfigured, config, demoMode } from "@/lib/config";
import { advogadoCadastrado, enviarOAB, gravarOAB, janela, lerFormularioOAB, type ProcessoEnviado } from "@/lib/oab";

export type EstadoOAB = { ok?: boolean; erro?: string; resumo?: { numero: string; urgencia: string }[] };

const txt = (f: FormData, k: string, max = 300) => String(f.get(k) || "").trim().slice(0, max);

export async function enviarPrioridades(_: EstadoOAB, f: FormData): Promise<EstadoOAB> {
  let email = "demo@local";
  if (!demoMode) {
    if (!authConfigured) return { erro: "O login não está configurado." };
    const { auth } = await import("@/auth");
    const s = await auth();
    if (!s?.user?.email) return { erro: "Sua sessão expirou. Entre de novo com sua conta Google." };
    email = s.user.email;
    if (!(await advogadoCadastrado(email))) return { erro: "A indicação de prioridades é exclusiva dos advogados cadastrados no Juízo." };
  }
  const j = janela();
  if (!j.aberto) return { erro: `O prazo deste mês terminou em ${j.fechaEm}. O envio reabre em ${j.reabreEm}.` };

  const nome = txt(f, "nome", 150);
  const oab = txt(f, "oab", 40);
  const processos: ProcessoEnviado[] = [0, 1, 2].map((i) => ({
    numero: txt(f, `p${i}_numero`, 40),
    justificativa: txt(f, `p${i}_just`, 2000),
    urgencia: txt(f, `p${i}_urg`, 2),
    legais: f.getAll(`p${i}_legal`).map((x) => String(x).slice(0, 80)),
    outro: txt(f, `p${i}_outro`, 150),
    responsavel: ["Gabinete", "Secretaria"].includes(txt(f, `p${i}_resp`, 20)) ? txt(f, `p${i}_resp`, 20) : "",
  }));

  const falta: string[] = [];
  if (!nome) falta.push("seu nome completo");
  if (!oab) falta.push("o número da OAB");
  processos.forEach((p, i) => {
    if (i > 0 && !p.numero && !p.justificativa) return;
    const r = `processo ${i + 1}`;
    if (!p.numero) falta.push(`o número do ${r}`);
    if (!p.justificativa) falta.push(`a justificativa do ${r}`);
    if (!p.urgencia) falta.push(`o nível de urgência do ${r}`);
    if (!p.responsavel) falta.push(`se a providência do ${r} é do Gabinete ou da Secretaria`);
    if (p.legais.includes("Outro") && !p.outro) falta.push(`qual é a prioridade "Outro" do ${r}`);
  });
  if (falta.length) return { erro: `Falta preencher: ${falta.join("; ")}.` };

  const enviados = processos.filter((p) => p.numero);
  const resumo = enviados.map((p) => ({ numero: p.numero, urgencia: p.urgencia }));
  if (demoMode) return { ok: true, resumo };

  let ok: boolean;
  if (config.oabFormUrl) {
    const est = await lerFormularioOAB();
    if (!est) return { erro: "Não foi possível falar com o formulário agora. Tente de novo em alguns minutos." };
    ok = await enviarOAB(est, { nome, oab, email, processos });
  } else {
    ok = await gravarOAB({ nome, oab, email, processos });
  }
  if (!ok) return { erro: "O envio não foi aceito. Se o prazo acabou de encerrar, o formulário já está fechado; caso contrário, tente de novo." };
  return { ok: true, resumo };
}
