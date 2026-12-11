"use server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/user";
import { ehVisitante, perfil } from "@/lib/papel";
import { demoMode } from "@/lib/config";
import { agendarDespachoInterno, diasSemPresencial } from "@/lib/despachos";

export type EstadoAgendar = {
  ok?: boolean;
  erro?: string;
  inicio?: string;
  email?: string;
  nome?: string;
  modalidade?: "video" | "presencial";
};

const txt = (f: FormData, k: string, max = 300) => String(f.get(k) || "").trim().slice(0, max);

/** Um servidor agenda o despacho em nome do advogado; a confirmação por e-mail vai para o advogado. */
export async function agendarParaAdvogado(_: EstadoAgendar, f: FormData): Promise<EstadoAgendar> {
  const u = await requireUser();
  if (await ehVisitante(u)) return { erro: "Juiz visitante tem acesso somente de leitura." };
  const eu = await perfil(u);
  const p = {
    inicio: txt(f, "inicio", 40),
    nome: txt(f, "nome", 150),
    oab: txt(f, "oab", 40),
    email: txt(f, "email", 150).toLowerCase(),
    telefone: txt(f, "telefone", 30),
    processo: txt(f, "processo", 40),
    assunto: txt(f, "assunto", 500),
    modalidade: (f.get("modalidade") === "presencial" ? "presencial" : "video") as "video" | "presencial",
  };
  const falta: string[] = [];
  if (!p.nome) falta.push("o nome do advogado");
  if (!p.oab) falta.push("o número da OAB");
  if (!p.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email)) falta.push("um e-mail válido do advogado (ele recebe a confirmação)");
  if (!p.processo) falta.push("o número do processo");
  if (!p.assunto) falta.push("o assunto do despacho");
  if (!p.inicio) falta.push("o horário");
  if (falta.length) return { erro: `Falta preencher ${falta.join(", ").replace(/, ([^,]*)$/, " e $1")}.` };
  if (p.modalidade === "presencial") {
    const dia = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(p.inicio));
    if ((await diasSemPresencial()).some((d) => d.data === dia)) {
      return { erro: "Neste dia o despacho é só por videoconferência. Escolha a videoconferência ou outro dia." };
    }
  }
  const base = { ok: true, inicio: p.inicio, email: p.email, nome: p.nome, modalidade: p.modalidade };
  if (demoMode) return base;
  const r = await agendarDespachoInterno({ ...p, porServidor: eu.nome });
  if (!r) return { erro: "O agendamento está indisponível agora. Tente de novo em alguns minutos." };
  if (r.erro) return { erro: r.erro };
  for (const rota of ["/despachos/agendar", "/magistrado", "/pauta", "/"]) revalidatePath(rota);
  return { ...base, inicio: r.inicio || p.inicio };
}
