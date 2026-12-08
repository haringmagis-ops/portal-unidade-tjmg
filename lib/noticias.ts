import "server-only";
import { XMLParser } from "fast-xml-parser";

export type Noticia = { titulo: string; link: string; data: Date | null; fonte: string };
export type Tribunal = { id: string; nome: string; site: string; itens: Noticia[] };

const GN = (q: string) =>
  `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=pt-BR&gl=BR&ceid=BR:pt-419`;

const FEEDS = [
  {
    id: "tjmg",
    nome: "TJMG",
    site: "https://www.tjmg.jus.br/portal-tjmg/noticias/",
    urls: ["https://www.tjmg.jus.br/data/rss/noticiasTJMG.xml", GN("site:tjmg.jus.br")],
  },
  {
    id: "stj",
    nome: "STJ",
    site: "https://www.stj.jus.br/sites/portalp/Comunicacao/Ultimas-noticias",
    urls: ["https://res.stj.jus.br/hrestp-c-portalp/RSS.xml", GN("site:stj.jus.br")],
  },
  {
    id: "stf",
    nome: "STF",
    site: "https://noticias.stf.jus.br/",
    urls: ["https://noticias.stf.jus.br/feed/", GN("site:noticias.stf.jus.br OR site:portal.stf.jus.br")],
  },
];

const DIAS_VELHO = 7;
const QTD = 5;

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@" });

function txt(v: unknown): string {
  if (v == null) return "";
  if (typeof v === "string" || typeof v === "number") return String(v);
  if (typeof v === "object" && "#text" in (v as Record<string, unknown>)) return String((v as Record<string, unknown>)["#text"]);
  return "";
}

/** Títulos genéricos que não são notícia (ex.: "Inteiro teor - STF", "Página inicial"). */
function lixo(t: string) {
  const s = t.toLowerCase();
  if (/^(inteiro teor|p[aá]gina inicial|not[ií]cias|portal|home|informativo)\b/.test(s)) return true;
  return s.split(/\s+/).length < 4;
}

function semRepetidos(itens: Noticia[]) {
  const vistos = new Set<string>();
  return itens.filter((n) => {
    const k = n.titulo.toLowerCase().slice(0, 60);
    if (vistos.has(k)) return false;
    vistos.add(k);
    return true;
  });
}

function parse(xml: string, googleNews: boolean): Noticia[] {
  const doc = parser.parse(xml);
  const raw = doc?.rss?.channel?.item ?? doc?.feed?.entry ?? [];
  const items = Array.isArray(raw) ? raw : [raw];
  return items
    .map((it: Record<string, unknown>) => {
      let titulo = txt(it.title).replace(/\s+/g, " ").trim();
      let fonte = "";
      if (googleNews) {
        const m = titulo.match(/\s+-\s+([^-]+)$/);
        if (m) {
          fonte = m[1].trim();
          titulo = titulo.slice(0, m.index).trim();
        }
        const src = it.source;
        if (src) fonte = txt(src).trim() || fonte;
      }
      let link = txt(it.link);
      if (!link && it.link && typeof it.link === "object") link = String((it.link as Record<string, unknown>)["@href"] || "");
      const ds = txt(it.pubDate) || txt(it.updated) || txt(it.published);
      const d = ds ? new Date(ds) : null;
      return { titulo, link: link.trim(), data: d && !isNaN(+d) ? d : null, fonte };
    })
    .filter((n: Noticia) => n.titulo && /^https?:\/\//.test(n.link) && !lixo(n.titulo));
}

async function fetchFeed(url: string): Promise<Noticia[]> {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(8000),
    headers: { "User-Agent": "Mozilla/5.0 PortalUnidadeTJMG" },
    next: { revalidate: 1800 },
  });
  if (!res.ok) throw new Error(String(res.status));
  return parse(await res.text(), url.includes("news.google.com"));
}

async function feedComFallback(urls: string[]): Promise<Noticia[]> {
  const limite = Date.now() - DIAS_VELHO * 86400000;
  let melhor: Noticia[] = [];
  for (const url of urls) {
    try {
      const itens = semRepetidos(await fetchFeed(url)).sort((a, b) => (b.data?.getTime() || 0) - (a.data?.getTime() || 0));
      const recentes = itens.filter((n) => !n.data || n.data.getTime() >= limite);
      if (recentes.length >= 2) return recentes.slice(0, QTD);
      if (itens.length > melhor.length) melhor = itens;
    } catch {
      // tenta a próxima fonte
    }
  }
  return melhor.slice(0, QTD);
}

export async function getNoticias(): Promise<Tribunal[]> {
  return Promise.all(
    FEEDS.map(async (f) => ({
      id: f.id,
      nome: f.nome,
      site: f.site,
      itens: (await feedComFallback(f.urls)).map((n) => ({ ...n, fonte: n.fonte || `Site do ${f.nome}` })),
    })),
  );
}
