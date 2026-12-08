import "server-only";
import { config, demoMode, googleConfigured } from "./config";
import { readSheet } from "./google";
import { chamar } from "./despachos";
import { unstable_cache } from "next/cache";

/**
 * Fotos da comarca para o quadro da página inicial. A equipe envia pelo portal;
 * o Apps Script guarda o arquivo numa pasta do Drive (link público só para leitura)
 * e registra na aba "Fotos". O juiz aprova; quem publica avisos sem validação também publica fotos direto.
 */

export type SituacaoFoto = "pendente" | "publicada" | "recusada" | "removida";
export type Foto = { id: string; em: string; por: string; email: string; legenda: string; arquivo: string; situacao: SituacaoFoto; url: string };

export const urlFoto = (arquivo: string, largura = 1600) => `https://lh3.googleusercontent.com/d/${arquivo}=w${largura}`;

const memoria: Foto[] = [];

/** Arquivos colocados direto na pasta "Fotos da Comarca" do Drive (atualiza a cada 5 min). */
const fotosDaPasta = unstable_cache(
  async () => (await chamar<{ fotos?: { id: string; nome: string; desc: string; em: string }[] }>({ acao: "fotosPasta" }))?.fotos || [],
  ["fotos-pasta"],
  { revalidate: 300, tags: ["fotos"] },
);

export async function getFotos(): Promise<Foto[]> {
  if (demoMode || !googleConfigured || !config.sheetMuralId) return [...memoria];
  let rows: string[][] = [];
  try {
    rows = await readSheet(config.sheetMuralId, "Fotos!A2:I2000", 60);
  } catch {
    return [];
  }
  const registradas = rows
    .filter((r) => r[0] && r[5])
    .map((r) => ({
      id: r[0],
      em: (r[1] || "").slice(0, 16),
      por: r[2] || "",
      email: r[3] || "",
      legenda: r[4] || "",
      arquivo: r[5],
      situacao: (["pendente", "publicada", "recusada", "removida"].includes(r[6]) ? r[6] : "pendente") as SituacaoFoto,
      url: urlFoto(r[5]),
    }));
  // Fotos postas direto na pasta pelo juiz ou pela chefia entram publicadas.
  let pasta: Awaited<ReturnType<typeof fotosDaPasta>> = [];
  try {
    pasta = await fotosDaPasta();
  } catch {
    /* sem acesso à pasta agora */
  }
  const conhecidas = new Set(registradas.map((f) => f.arquivo));
  const avulsas: Foto[] = pasta
    .filter((f) => !conhecidas.has(f.id))
    .map((f) => ({ id: "d-" + f.id, em: f.em, por: "", email: "", legenda: /^(img|dsc|foto|photo|whatsapp|pxl|\d)/i.test(f.nome) ? "" : f.nome, arquivo: f.id, situacao: "publicada", url: urlFoto(f.id) }));
  return [...registradas, ...avulsas];
}

export async function gravarFoto(d: {
  op: "enviar" | "aprovar" | "recusar" | "remover";
  por: string;
  email?: string;
  id?: string;
  base64?: string;
  tipo?: string;
  legenda?: string;
  publicar?: boolean;
}): Promise<{ ok?: boolean; erro?: string; situacao?: string }> {
  if (demoMode || !googleConfigured || !config.sheetMuralId) {
    if (d.op === "enviar") {
      const id = Math.random().toString(36).slice(2, 10);
      const sit: SituacaoFoto = d.publicar ? "publicada" : "pendente";
      memoria.unshift({ id, em: new Date().toLocaleString("pt-BR").slice(0, 16), por: d.por, email: d.email || "", legenda: d.legenda || "", arquivo: id, situacao: sit, url: `data:${d.tipo || "image/jpeg"};base64,${d.base64}` });
      return { ok: true, situacao: sit };
    }
    const f = memoria.find((x) => x.id === d.id);
    if (!f) return { erro: "Foto não encontrada." };
    f.situacao = d.op === "aprovar" ? "publicada" : d.op === "recusar" ? "recusada" : "removida";
    return { ok: true };
  }
  const r = await chamar<{ ok?: boolean; erro?: string; situacao?: string }>({ acao: "foto", ...d });
  return r || { erro: "Não foi possível salvar agora. Tente de novo em alguns minutos." };
}
