/**
 * Raio-X da comarca: leitura do JSON da skill "painel-saude-comarca" (formato 1, sem versão, ou formato 2).
 * Puro (sem "server-only"): usado no servidor para montar a página e no navegador para conferir o arquivo antes do envio.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */
export type Json = Record<string, any>;

export type Quem = "gabinete" | "secretaria" | "chefia" | "juiz";
export type Status = "critico" | "serio" | "atencao" | "bom" | "nd" | "nao_lido";

export type Item = {
  k: string;          // chave estável (número do processo ou lote)
  n: string | null;   // número do processo (null em lote)
  r: string;          // recorte (civel, criminal, jec, jecrim...)
  fr: string;         // id da frente
  q: Quem;            // quem age
  src: string;        // lista de origem
  destaque: string;   // trecho em destaque (ex.: "Sem decisão.")
  situacao: string;
  detalhe: string;
  fazer: string;
  fila: string;
  tempo: string;
  qtd?: number;
  raw?: Json;
};

export type Frente = {
  id: string; st: Status; t: string; pq: string; q: Quem; al: number | null; als: string;
  feito: string; pr: string; parc?: string;
};

export type Modelo = {
  versao: string;
  proprias: boolean;          // frentes vieram prontas da skill
  dataCorte: string | null;   // aaaa-mm-dd
  validoAte: string | null;   // aaaa-mm-dd
  aviso: string;
  frentes: Frente[];
  itens: Item[];
};

export const QUEM_NOME: Record<string, string> = { gabinete: "Gabinete", secretaria: "Secretaria", chefia: "Chefia", juiz: "Juiz" };
export const RECORTE_NOME: Record<string, string> = {
  consolidado: "Comarca", comarca: "Comarca", civel: "Vara cível", criminal: "Vara criminal", crime: "Vara criminal", jec: "JEC", jecrim: "JECrim",
};
const SIT: Record<string, string> = {
  confirmada: "Pronta para baixa", pendencia: "Pendência antes de arquivar", depende_de_sentenca: "Falta a sentença",
  indevida: "Etiqueta indevida", indeterminada: "Conferir nos autos",
};
const TIPO: Record<string, string> = {
  mpu: "mpu", urgencia: "urg", reuPreso: "preso", poderPublico: "pp", prescricao: "presc", suspensaoVencida: "susp", bens: "bens", pauta: "pauta",
};

const s = (v: unknown) => (v == null ? "" : String(v));
const nf = (v: unknown) => (v == null || v === "" || isNaN(Number(v)) ? s(v) : Number(v).toLocaleString("pt-BR"));
/** Petição juntada depois da intimação: true ou texto começando por "sim" (o "não" e o "verificar" não contam). */
const hm = (x: Json | undefined) => !!x && (x.houveManifestacao === true || /^sim\b/i.test(s(x.houveManifestacao)));
const gabF = (f: string) => /Elaborar|Minutar|Confirmar|MAGISTRADO|ASSESSOR/.test(f || "");
const quem = (v: unknown, padrao: Quem): Quem => {
  const x = s(v).toLowerCase();
  if (x === "juiz") return "gabinete";
  return x === "gabinete" || x === "secretaria" || x === "chefia" ? (x as Quem) : padrao;
};

/** Data "aaaa-mm-dd" a partir de "aaaa-mm-dd" ou do primeiro "dd/mm/aaaa" do texto. */
export function dataIso(v: unknown): string | null {
  const t = s(v);
  let m = t.match(/(\d{4})-(\d\d)-(\d\d)/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = t.match(/(\d\d)\/(\d\d)\/(\d{4})/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : null;
}
export const dataBr = (iso: string | null) => (iso ? iso.split("-").reverse().join("/") : "—");
function mais7(iso: string) {
  const [a, m, d] = iso.split("-").map(Number);
  const x = new Date(Date.UTC(a, m - 1, d + 7));
  return x.toISOString().slice(0, 10);
}

function primeiro(D: Json) { return Array.isArray(D.recortes) ? D.recortes[0] || {} : {}; }
function kpi(D: Json, re: RegExp) { const k = (primeiro(D).kpis || []).find((x: Json) => re.test(s(x.nome))); return k ? k.valor : null; }
function risco(D: Json, re: RegExp) { const k = (primeiro(D).riscos || []).find((x: Json) => re.test(s(x.nome))); return k ? k.valor : null; }

/** Chave de um item: lista + número (ou padrão e fila, no lote); repetida na mesma lista ganha "#2", "#3"...
 * A página do painel (lib/raiox-painel.ts) calcula a mesma chave: mudar nos dois lugares. */
export function chaveDe(src: string, x: Json, vistas: Map<string, number>): string {
  const base = `${src}|${s(x.numero) || `lote:${s(x.padrao)}|${s(x.fila)}`}`.slice(0, 100);
  const n = (vistas.get(base) || 0) + 1;
  vistas.set(base, n);
  return n > 1 ? `${base}#${n}` : base;
}

export function montar(D: Json): Modelo {
  const L: Json = D.listas || {};
  const itens: Item[] = [];
  const vistas = new Map<string, number>();
  const add = (src: string, x: Json, o: Omit<Item, "k" | "n" | "r" | "src" | "raw">) =>
    itens.push({ src, raw: x, k: chaveDe(src, x, vistas), n: x.numero ? s(x.numero) : null, r: s(x.recorte), ...o });

  for (const x of (L.riscos || []) as Json[]) {
    const r = s(x.risco);
    const fr = x.tipo ? TIPO[s(x.tipo)] || s(x.tipo) : /Medida protetiva/i.test(r) ? "mpu" : /urgente/i.test(r) ? "urg" : /preso/i.test(r) ? "preso" : "outros";
    let q = quem(x.quem, gabF(s(x.fila)) ? "gabinete" : "secretaria");
    if (!x.quem && /desatualizada/i.test(r)) q = "chefia";
    add("riscos", x, {
      fr, q, destaque: /sem decisão/i.test(r) ? "Sem decisão." : "", situacao: r, detalhe: s(x.detalhe),
      fazer: s(x.providencia), fila: s(x.fila), tempo: s(x.limite).replace("concluso desde ", "desde "),
    });
  }
  for (const x of (L.decurso || []) as Json[]) {
    add("decurso", x, {
      fr: "dec", q: quem(x.quem, "secretaria"), destaque: hm(x) ? "Petição já juntada: fila errada." : "",
      situacao: hm(x) ? "" : `Prazo de ${s(x.prazoDe)} vencido em ${s(x.fimDoPrazo) || "—"}`, detalhe: "",
      fazer: s(x.movimentacao), fila: s(x.fila), tempo: x.diasNaFila != null ? `${x.diasNaFila} dias na fila` : "",
    });
  }
  for (const x of (L.etiquetaExtincao || []) as Json[]) {
    add("etiquetaExtincao", x, {
      fr: "baixa", q: /indevida|indeterminada/.test(s(x.situacao)) ? "chefia" : quem(x.quem, "secretaria"), destaque: "",
      situacao: SIT[s(x.situacao)] || s(x.situacao), detalhe: s(x.motivo), fazer: s(x.movimentacao), fila: s(x.fila), tempo: "",
    });
  }
  for (const x of (L.antigos || []) as Json[]) {
    add("antigos", x, {
      fr: "meta2", q: /gabinete/.test(s(x.motivo)) || gabF(s(x.fila)) ? "gabinete" : "secretaria", destaque: "",
      situacao: `${s(x.classe)} distribuído em ${s(x.distribuicao)}`, detalhe: "", fazer: s(x.motivo) || "conferir",
      fila: s(x.fila), tempo: x.diasParado != null ? `${x.diasParado} dias sem movimento` : "",
    });
  }
  for (const x of (L.lotes || []) as Json[]) {
    add("lotes", x, {
      fr: "lotes", q: "chefia", qtd: Number(x.qtd) || 0, destaque: "",
      situacao: `Lote de ${nf(x.qtd)}: ${s(x.padrao)}${x.conferido ? "" : " (não conferido)"}`, detalhe: s(x.ferramenta),
      fazer: s(x.acaoEmLote), fila: s(x.fila), tempo: "",
    });
  }
  for (const x of (L.poderPublico || []) as Json[]) {
    add("poderPublico", x, {
      fr: "pp", q: quem(x.quem, x.grupo === "secretaria" ? "secretaria" : "gabinete"), destaque: x.liminarPendente ? "liminar pendente" : /^[—–-]?$/.test(s(x.alerta).trim()) ? "" : s(x.alerta),
      situacao: `${s(x.tipo)} · ${s(x.ente)}${x.polo ? ` (${s(x.polo)})` : ""}`, detalhe: [s(x.fase), x.metaCNJ ? `meta ${s(x.metaCNJ)}` : ""].filter(Boolean).join(" · "),
      fazer: s(x.providencia), fila: s(x.fila), tempo: x.diasParado != null ? `${x.diasParado} dias sem movimento` : "",
    });
  }
  for (const x of (L.acoesColetivas || []) as Json[]) {
    add("acoesColetivas", x, {
      fr: "col", q: quem(x.quem, x.grupo === "secretaria" ? "secretaria" : "gabinete"), destaque: x.liminarPendente ? "liminar pendente" : s(x.alerta),
      situacao: `${s(x.tipo)} · ${s(x.objeto)} · ${s(x.autor)} × ${s(x.reu)}`, detalhe: [s(x.fase), x.metaCNJ ? s(x.metaCNJ) : ""].filter(Boolean).join(" · "),
      fazer: s(x.providencia), fila: s(x.fila), tempo: x.diasParado != null ? `${x.diasParado} dias sem movimento` : "",
    });
  }
  const cnt = (fr: string, f?: (i: Item) => boolean) => itens.filter((i) => i.fr === fr && (!f || f(i))).length;

  let frentes: Frente[];
  const proprias = Array.isArray(D.foco) && D.foco.length > 0;
  if (proprias) {
    frentes = (D.foco as Json[]).slice().sort((a, b) => (Number(a.ordem) || 0) - (Number(b.ordem) || 0)).map((f) => {
      const id = s(f.id) || s(f.titulo);
      let flt: Json | null = null;
      if (f.filtro && typeof f.filtro === "object") flt = f.filtro;
      else if (f.filtro) flt = Object.fromEntries(s(f.filtro).split(/[;,]/).map((p) => p.split("=").map((t) => t.trim())).filter((p) => p[0]));
      for (const i of itens) {
        if (i.src === f.lista && (!flt || Object.entries(flt).every(([k, v]) => s(i.raw?.[k]) === s(v)))) i.fr = id;
      }
      const st = (["critico", "serio", "atencao", "bom", "nd", "nao_lido"].includes(s(f.status)) ? s(f.status) : "atencao") as Status;
      return {
        id, st, t: s(f.titulo), pq: s(f.porque), q: (["gabinete", "secretaria", "chefia", "juiz"].includes(s(f.quem)) ? s(f.quem) : "gabinete") as Quem,
        al: f.alcance == null ? null : Number(f.alcance), als: st === "nao_lido" ? "não lido" : "processos",
        feito: s(f.criterioFeito), pr: s(f.prazo),
      };
    });
    for (const f of frentes) {
      const n = cnt(f.id);
      if (f.al != null && n && n < f.al) f.parc = `Lista com ${nf(n)} de ${nf(f.al)}.`;
      else if (f.al != null && n > f.al) f.parc = `A lista traz ${nf(n)}, mais que o alcance (${nf(f.al)}): conferir.`;
    }
  } else {
    const mpuSem = cnt("mpu", (i) => !!i.destaque), mpuK = risco(D, /protetiva sem decisão/i);
    const urg = risco(D, /urgentes/i), pre = risco(D, /Réu preso/i), dec = kpi(D, /decurso/i), bx = kpi(D, /extinção/i), m2 = kpi(D, /Meta 2/i);
    const n = (v: unknown, alt: number) => (v == null || isNaN(Number(v)) ? alt : Number(v));
    frentes = [
      { id: "mpu", st: mpuSem ? "critico" : "atencao", t: "Medidas protetivas sem decisão ou com incidente parado",
        pq: `${nf(mpuSem)} sem decisão na lista conferida nos autos; ${nf(cnt("mpu") - mpuSem)} conclusas para incidente.`,
        q: "juiz", al: cnt("mpu"), als: `${nf(mpuSem)} sem decisão`, feito: "Nenhuma medida protetiva sem decisão há mais de 24 h; incidentes decididos em até 10 dias.", pr: "Hoje",
        parc: mpuK != null && Number(mpuK) !== mpuSem ? `O indicador conta ${nf(mpuK)} sem decisão e a lista traz ${nf(mpuSem)}: conferir.` : undefined },
      { id: "urg", st: "serio", t: "Pedidos urgentes conclusos há mais de 10 dias", pq: "Pedidos de urgência esperando na tarefa do gabinete.",
        q: "gabinete", al: n(urg, cnt("urg")), als: "conclusos", feito: "Nenhum pedido urgente com mais de 10 dias na tarefa.", pr: "7 dias" },
      { id: "preso", st: "serio", t: "Réus presos: custódia e revisão do art. 316", pq: "Custódia e revisão nonagesimal a conferir; etiquetas que apontam preso já solto.",
        q: "gabinete", al: n(pre, cnt("preso")), als: "com a etiqueta", feito: "100% dos presos com a custódia conferida e a revisão em dia.", pr: "15 dias" },
      { id: "pp", st: "nao_lido", t: "Poder público e processos de impacto", pq: "Esta rodada não separou ações civis públicas, populares, improbidade, saúde e Fazenda.",
        q: "juiz", al: null, als: "não lido", feito: "Lista conferida nos autos, sem liminar pendente e sem processo parado há mais de 60 dias.", pr: "Próxima rodada" },
      { id: "dec", st: "atencao", t: "Decursos de prazo: tirar da fila e dar o ato",
        pq: `A movimentação mais barata da unidade. ${nf(cnt("dec", (i) => hm(i.raw)))} já têm petição juntada e estão na fila errada.`,
        q: "secretaria", al: n(dec, cnt("dec")), als: "em decurso", feito: "Fila de decurso com no máximo 15 dias de permanência.", pr: "30 dias" },
      { id: "baixa", st: "atencao", t: "Baixar o que já acabou", pq: "Processos com a etiqueta de extinção conferidos: prontos para baixa, com pendência ou com etiqueta indevida.",
        q: "secretaria", al: n(bx, cnt("baixa")), als: "prontos para baixa", feito: "Confirmados baixados e etiquetas indevidas corrigidas.", pr: "30 dias" },
      { id: "meta2", st: "atencao", t: "Meta 2 do CNJ até 31/12", pq: "Processos distribuídos até 2022 com a etiqueta da Meta 2.",
        q: "gabinete", al: n(m2, cnt("meta2")), als: "pela etiqueta", feito: "80% dos processos da Meta 2 julgados até 31/12.", pr: "até 31/12" },
    ];
    for (const f of frentes) {
      if (f.parc) continue;
      const c = f.id === "baixa" ? cnt("baixa", (i) => i.situacao === SIT.confirmada) : cnt(f.id);
      if (f.al != null && c && c < f.al) f.parc = `Lista parcial: ${nf(c)} de ${nf(f.al)}.`;
    }
    if (cnt("pp")) Object.assign(frentes.find((f) => f.id === "pp")!, { st: "atencao", t: "Poder público: execução fiscal, Fazenda, saúde e crimes contra a Administração", al: cnt("pp"), als: "processos", pq: `${nf(cnt("pp", (i) => !!i.destaque))} com alerta (liminar pendente, parado há mais de 60 dias, suspensão vencida, RPV a expedir).` });
    const nc = cnt("col"), lp = cnt("col", (i) => i.destaque === "liminar pendente");
    frentes.splice(frentes.findIndex((f) => f.id === "pp") + 1, 0, nc
      ? { id: "col", st: lp ? "serio" : "atencao", t: "Ações coletivas: ACP, popular, improbidade, MS coletivo e TAC", pq: `${nf(nc)} ações coletivas; ${nf(lp)} com liminar pendente.`, q: "juiz", al: nc, als: "ações coletivas", feito: "Nenhuma liminar pendente; nenhuma ação coletiva parada há mais de 60 dias; metas do CNJ em dia.", pr: "30 dias" }
      : { id: "col", st: "nao_lido", t: "Ações coletivas: ACP, popular, improbidade, MS coletivo e TAC", pq: "Esta rodada não separou as ações coletivas.", q: "juiz", al: null, als: "não lido", feito: "Lista conferida nos autos, sem liminar pendente.", pr: "Próxima rodada" });
    // frentes sem nenhum dado somem (exceto poder público e ações coletivas, que avisam que não foram lidos)
    frentes = frentes.filter((f) => f.id === "pp" || f.id === "col" || cnt(f.id) > 0 || (f.al != null && f.al > 0));
  }
  if (cnt("lotes") && !frentes.some((f) => f.id === "lotes")) {
    frentes.push({ id: "lotes", st: "atencao", t: "Lotes para tratar em bloco", pq: "Processos iguais na mesma fila, que admitem o mesmo ato.", q: "chefia", al: cnt("lotes"), als: "lotes", feito: "Lotes conferidos e distribuídos.", pr: "30 dias" });
  }
  const dataCorte = dataIso(D.dataCorte) || dataIso(D.corte);
  const validoAte = dataIso(D.validoAte) || (dataCorte ? mais7(dataCorte) : null);
  for (const i of itens) delete i.raw;
  return { versao: s(D.versaoEsquema) || "1", proprias, dataCorte, validoAte, aviso: s(D.aviso), frentes, itens };
}

export type Conferencia = {
  erro: boolean;
  checagens: { tipo: "ok" | "aviso" | "erro"; texto: string }[];
  resumo?: { dataCorte: string | null; validoAte: string | null; versao: string; frentes: number; itens: number; listas: Record<string, number>; sigilosos: number };
};

/** Confere o arquivo antes do envio (no navegador e de novo no servidor). */
export function conferir(texto: string, rodadaNoAr?: string | null, hoje?: string): Conferencia {
  const ch: Conferencia["checagens"] = [];
  let D: Json;
  try { D = JSON.parse(texto); } catch (e) { return { erro: true, checagens: [{ tipo: "erro", texto: `O arquivo não é um JSON válido (${(e as Error).message}).` }] }; }
  if (!D || typeof D !== "object" || Array.isArray(D)) return { erro: true, checagens: [{ tipo: "erro", texto: "O arquivo não tem o formato da rodada do raio-x." }] };
  const req: [string, boolean][] = [
    ["recortes", Array.isArray(D.recortes) && D.recortes.length > 0],
    ["listas", !!D.listas && typeof D.listas === "object"],
    ["data de corte", !!(dataIso(D.dataCorte) || dataIso(D.corte))],
  ];
  let erro = false;
  for (const [n, ok] of req) { ch.push({ tipo: ok ? "ok" : "erro", texto: ok ? `Tem ${n}.` : `Falta ${n}.` }); if (!ok) erro = true; }
  if (erro) return { erro, checagens: ch };
  const m = montar(D);
  ch.push(D.versaoEsquema ? { tipo: "ok", texto: `Formato ${s(D.versaoEsquema)}.` } : { tipo: "aviso", texto: "Formato antigo (sem versão): o portal monta as frentes a partir das listas." });
  ch.push(m.proprias ? { tipo: "ok", texto: `${m.frentes.length} frentes vieram prontas da skill.` } : { tipo: "aviso", texto: "As frentes não vieram no arquivo (campo foco)." });
  if (!(D.listas.poderPublico || []).length) ch.push({ tipo: "aviso", texto: "Sem a lista do poder público." });
  if (!(D.listas.acoesColetivas || []).length) ch.push({ tipo: "aviso", texto: "Sem a lista das ações coletivas." });
  if (/eproc n[ãa]o lido/i.test(s(D.aviso) + s(D.corte))) ch.push({ tipo: "aviso", texto: "O eproc não foi lido nesta rodada." });
  if (((D.metodo && D.metodo.limitacoes) || []).some((l: unknown) => /parcia/i.test(s(l)))) ch.push({ tipo: "aviso", texto: "O método declara listas parciais." });
  for (const f of m.frentes) if (f.parc && /conferir/.test(f.parc)) ch.push({ tipo: "aviso", texto: `${f.t}: ${f.parc}` });
  if (hoje && m.validoAte && m.validoAte < hoje) ch.push({ tipo: "aviso", texto: `A rodada já está vencida (validade ${dataBr(m.validoAte)}).` });
  if (rodadaNoAr && m.dataCorte && m.dataCorte < rodadaNoAr) ch.push({ tipo: "aviso", texto: `É mais antiga que a rodada no ar (${dataBr(rodadaNoAr)}).` });
  const listas: Record<string, number> = {};
  for (const k of ["riscos", "decurso", "etiquetaExtincao", "poderPublico", "acoesColetivas", "lotes", "antigos"]) listas[k] = (D.listas[k] || []).length;
  const sigilosos = Object.values(D.listas as Json).flat().filter((x: unknown) => /segredo/i.test(JSON.stringify(x))).length;
  return { erro: false, checagens: ch, resumo: { dataCorte: m.dataCorte, validoAte: m.validoAte, versao: m.versao, frentes: m.frentes.length, itens: m.itens.length, listas, sigilosos } };
}

export type Critico = { t: string; n: number; st: "critico" | "serio" };

/** Questões críticas da rodada (faixa no topo do portal e no Raio-X): frentes críticas ou sérias, menos poder público e ações coletivas,
 * mais as liminares pendentes nesses processos e os decursos com petição já juntada. */
export function criticos(m: Modelo): Critico[] {
  const out: Critico[] = [];
  const cnt = (fn: (i: Item) => boolean) => m.itens.filter(fn).length;
  for (const f of m.frentes) {
    if ((f.st !== "critico" && f.st !== "serio") || f.id === "pp" || f.id === "col" || /poder p[úu]blico|a[çc][õo]es coletivas/i.test(f.t)) continue;
    out.push({ t: f.t, n: f.al ?? cnt((i) => i.fr === f.id), st: f.st });
  }
  const lim = cnt((i) => (i.src === "poderPublico" || i.src === "acoesColetivas") && i.destaque === "liminar pendente");
  if (lim) out.push({ t: "Liminar pendente em processo do poder público ou ação coletiva", n: lim, st: "critico" });
  const pet = cnt((i) => i.src === "decurso" && /^Petição já juntada/.test(i.destaque));
  if (pet) out.push({ t: "Decursos com petição já juntada (fila errada)", n: pet, st: "serio" });
  return out.sort((a, b) => (a.st === b.st ? 0 : a.st === "critico" ? -1 : 1));
}
