import type { Metadata } from "next";
import Link from "next/link";
import "./mesa.css";
import { requireUser } from "@/lib/user";
import { perfil } from "@/lib/papel";
import { ymd } from "@/lib/datas";
import { seguro } from "@/lib/seguro";
import { demoMode } from "@/lib/config";
import { aberta, comServidor, getProvidencias, ordenarProv, SITUACOES_PROV, type Providencia } from "@/lib/providencias";
import { getFichas, setoresDe, type Ficha } from "@/lib/pessoas";
import { getAudienciasPreparo, type AudienciaPreparo } from "@/lib/preparo";
import { getFila, getPauta, type Pedido } from "@/lib/dados";
import { getAvisos } from "@/lib/avisos";
import { listarDespachos, type DespachoMarcado } from "@/lib/despachos";
import { aguardando, listarConferencia, rotuloAto, rotuloSistema, rotuloUrgencia } from "@/lib/conferencia";
import { Vazio } from "@/components/Vazio";
import { FilaDoSetor } from "@/components/PainelProvidencias";
import { ProvidenciaItem } from "@/components/Providencias";
import { ListaConferencia } from "@/components/Conferencia";
import { BotaoAssinado } from "@/components/BotaoAssinado";

export const metadata: Metadata = { title: "Minha mesa" };
export const dynamic = "force-dynamic";

const br = (d: string) => (d ? `${d.slice(8, 10)}/${d.slice(5, 7)}` : "");
const dataIso = (s: string) => s.replace(/^(\d{2})\/(\d{2})\/(\d{4})(.*)$/, "$3-$2-$1$4");

function saudacao() {
  const h = Number(new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", hour12: false }).format(new Date()));
  return h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
}
function diaLongo(d: string) {
  const s = new Date(d + "T12:00:00Z").toLocaleDateString("pt-BR", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

type Tom = "terra" | "verde" | "azul" | "ink";

/** Cartão simples da mesa (o que não é providência: preparo, assinatura, despacho, aviso). */
function Tarefa({ tom = "ink", badges, titulo, meta, acao }: { tom?: Tom; badges: { txt: string; tom?: "urgente" | "ok" | "info" }[]; titulo: string; meta?: string; acao?: React.ReactNode }) {
  const cls = (t?: string) => (t === "urgente" ? "s-atrasado" : t === "ok" ? "s-concluido" : t === "info" ? "s-andamento" : "s-pendente");
  return (
    <article className={`mesa-cartao ${tom === "ink" ? "" : tom}`}>
      <div className="comp-topo">
        {badges.map((b, i) => <span key={i} className={`comp-sit ${cls(b.tom)}`}>{b.txt}</span>)}
      </div>
      <div className="prov-desc">{titulo}</div>
      {meta && <div className="comp-rodape muted">{meta}</div>}
      {acao}
    </article>
  );
}

type ItemAgora = { k: string; el: React.ReactNode };
const chave = (urgente: boolean, prazo: string, em: string) => `${urgente ? 0 : 1}|${prazo || "9999-99-99"}|${dataIso(em)}`;

/** Próximos 7 dias: prazos de providências e audiências a preparar. */
function MinhaSemana({ provs, preparo, hoje }: { provs: Providencia[]; preparo: AudienciaPreparo[]; hoje: string }) {
  const fim = new Date(hoje + "T12:00:00Z");
  fim.setUTCDate(fim.getUTCDate() + 7);
  const ate = fim.toISOString().slice(0, 10);
  const itens: { d: string; txt: string; urg: boolean }[] = [];
  for (const p of provs) {
    if (p.prazo && p.prazo <= ate && comServidor(p)) itens.push({ d: p.prazo, txt: p.descricao.slice(0, 48), urg: p.urgente || p.prazo <= hoje });
  }
  for (const x of preparo) {
    if (x.dia <= ate && x.prep.situacao !== "pronta") itens.push({ d: x.dia, txt: `Audiência: ${x.aud.title.slice(0, 40)}`, urg: x.alerta });
  }
  itens.sort((a, b) => a.d.localeCompare(b.d));
  if (!itens.length) return null;
  return (
    <section aria-labelledby="ms-sem">
      <h2 id="ms-sem" className="sec">Minha semana</h2>
      <div className="mesa-cartao">
        <ul className="mesa-lista">
          {itens.slice(0, 8).map((i, n) => (
            <li key={n}>
              <span>{i.txt}</span>
              <span className={`tn ${i.urg ? "" : "muted"}`} style={i.urg ? { color: "var(--urgent)", fontWeight: 700 } : undefined}>
                {i.d < hoje ? `venceu ${br(i.d)}` : i.d === hoje ? "hoje" : br(i.d)}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Quadro da chefia: a carga do setor, pessoa a pessoa. Só a chefia do setor e o juiz veem. */
function QuadroCarga({ titulo, prefixo, provs, fichas, hoje }: { titulo: string; prefixo: string; provs: Providencia[]; fichas: Ficha[]; hoje: string }) {
  const nomes = new Set(fichas.filter((f) => f.setor === prefixo).map((f) => f.nome));
  const doSetor = provs.filter(
    (p) => comServidor(p) && (p.setorDestino === prefixo || p.setorDestino.startsWith(prefixo + "/") || nomes.has(p.para) || nomes.has(p.responsavel)),
  );
  const semResp = doSetor.filter((p) => p.setorDestino && !p.responsavel);
  const porPessoa = new Map<string, { n: number; urg: number; venc: number }>();
  for (const p of doSetor) {
    const quem = p.responsavel || p.para;
    if (!quem) continue;
    const x = porPessoa.get(quem) || { n: 0, urg: 0, venc: 0 };
    x.n += 1;
    if (p.urgente) x.urg += 1;
    if (p.prazo && p.prazo <= hoje) x.venc += 1;
    porPessoa.set(quem, x);
  }
  const linhas = [...porPessoa.entries()].sort((a, b) => b[1].urg - a[1].urg || b[1].n - a[1].n);
  if (!semResp.length && !linhas.length) return null;
  return (
    <section aria-labelledby="ms-carga">
      <h2 id="ms-carga" className="sec">{titulo} — quem está com o quê <span className="muted" style={{ fontSize: 13, fontWeight: 500 }}>· só a chefia e o juiz veem</span></h2>
      <div className="mesa-cartao">
        <ul className="mesa-lista">
          {semResp.length > 0 && (
            <li>
              <span><b style={{ color: "var(--terra)" }}>Sem responsável</b> — {semResp.length} na fila do setor</span>
              <Link href="/providencias" style={{ fontSize: 13, fontWeight: 600 }}>ver a fila</Link>
            </li>
          )}
          {linhas.map(([nome, x]) => (
            <li key={nome}>
              <span><b>{nome.split(" ").slice(0, 2).join(" ")}</b> — {x.n} em aberto{x.urg > 0 ? `, ${x.urg} urgente${x.urg === 1 ? "" : "s"}` : ""}{x.venc > 0 ? `, ${x.venc} com prazo vencido` : ""}</span>
              <span className={`comp-sit ${x.urg || x.venc ? "s-atrasado" : "s-concluido"}`}>{x.urg || x.venc ? "atenção" : "em dia"}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Coluna da direita: os pedidos que eu fiz, compactos. */
function PedidasPorMim({ provs, eu }: { provs: Providencia[]; eu: { nome: string } }) {
  const minhas = ordenarProv(provs.filter((p) => p.por === eu.nome && aberta(p)));
  if (!minhas.length) return null;
  return (
    <section aria-labelledby="ms-pm">
      <h2 id="ms-pm" className="sec">Pedidas por mim</h2>
      {minhas.slice(0, 4).map((p) => (
        <div key={p.id} className="mesa-cartao verde">
          <div className="prov-desc" style={{ fontSize: 14.5 }}>{p.descricao.slice(0, 90)}{p.descricao.length > 90 ? "…" : ""}</div>
          <p className="sub" style={{ margin: "6px 0 0" }}>
            {p.para ? <>Para <b>{p.para.split(" ")[0]}</b></> : <>Setor: <b>{p.setorDestino}</b>{p.responsavel ? <> · assumida por <b>{p.responsavel.split(" ")[0]}</b></> : " · ninguém assumiu ainda"}</>}
            {" · "}{SITUACOES_PROV[p.situacao].toLowerCase()}
          </p>
          <p className="sub" style={{ margin: "6px 0 0" }}><Link href="/providencias">Ver a conversa</Link></p>
        </div>
      ))}
    </section>
  );
}

function DeOndeVem({ texto }: { texto: string }) {
  return (
    <div className="mesa-cartao">
      <b style={{ fontSize: 14 }}>De onde vem cada coisa</b>
      <p className="sub">{texto}</p>
    </div>
  );
}

const VERBO: Record<string, string> = {
  pendente: "pediu", andamento: "marcou em andamento", cumprida: "marcou como cumprida", ajuste: "reabriu para ajuste",
  finalizada: "finalizou", cancelada: "cancelou", editada: "editou o pedido", assumida: "assumiu", "comentário": "comentou em", devolvida: "devolveu ao setor",
};

function UltimasInteracoes({ lista }: { lista: Providencia[] }) {
  const eventos = lista
    .flatMap((p) => p.historico.map((h) => ({ ...h, titulo: p.descricao.slice(0, 55) + (p.descricao.length > 55 ? "…" : "") })))
    .sort((a, b) => dataIso(b.em).localeCompare(dataIso(a.em)))
    .slice(0, 8);
  if (!eventos.length) return null;
  return (
    <section aria-labelledby="ms-feed">
      <h2 id="ms-feed" className="sec">Últimas interações no canal</h2>
      <div className="mesa-cartao">
        <ul className="mesa-lista mesa-feed">
          {eventos.map((e, i) => (
            <li key={i}><b>{(e.por || "—").split(" ").slice(0, 2).join(" ")}</b> {VERBO[e.situacao] || e.situacao} &quot;{e.titulo}&quot; <span className="tn">· {e.em.slice(11, 16) || e.em.slice(0, 5)}</span></li>
          ))}
        </ul>
        <p className="sub"><Link href="/providencias">Ver tudo em Providências</Link></p>
      </div>
    </section>
  );
}

export default async function MinhaMesa() {
  const u = await requireUser();
  const eu = await perfil(u);
  const hoje = ymd();
  const [provsT, meusSetores, preparoT, fichasT] = await Promise.all([
    seguro(getProvidencias()),
    setoresDe(u.email),
    seguro(getAudienciasPreparo()),
    seguro(getFichas()),
  ]);
  const provs = provsT || [];
  const preparo = preparoT?.lista || [];
  const fichas = fichasT || [];
  const fichaMinha = fichas.find((f) => f.email.trim().toLowerCase() === u.email.toLowerCase());
  const chefeContadoria = !eu.magistrado && !eu.chefia && /chefe de contadoria/i.test(`${fichaMinha?.cargo || ""} ${fichaMinha?.perfil || ""}`);
  const cab = (sub: string) => (
    <div>
      <h1 className="titulo-sm">Minha mesa</h1>
      <p className="sub">{saudacao()}, {eu.nome.split(" ")[0]} — {diaLongo(hoje)}. {sub}</p>
    </div>
  );
  const erro = !provsT && <Vazio tom="erro">Não foi possível ler as providências agora. Tente de novo em alguns minutos.</Vazio>;

  /* ---------------- Mesa do magistrado ---------------- */
  if (eu.magistrado) {
    const [filaT, avisosT, pautaT] = await Promise.all([seguro(getFila(0)), seguro(getAvisos()), seguro(getPauta(hoje, 1))]);
    const fila = filaT?.pedidos || [];
    const urgentes = fila.filter((p) => p.cor === "urgente");
    const conferir = ordenarProv(provs.filter((p) => p.situacao === "cumprida"));
    const avisosPend = (avisosT || []).filter((a) => a.situacao === "pendente");
    const despachosT: DespachoMarcado[] | null = demoMode
      ? [{ id: "d1", titulo: "Despacho – Dra. Fulana de Tal (OAB 123.456)", inicio: new Date().toISOString(), fim: "", email: "", processo: "5000123-45.2026.8.13.0000", descricao: "" }]
      : await seguro(listarDespachos());
    const despHoje = (despachosT || []).filter((d) => d.inicio.slice(0, 10) === new Date().toISOString().slice(0, 10));
    const pautaHoje = pautaT?.dias?.[0]?.audiencias || [];
    const hora = (iso: string) => new Date(iso).toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" });

    // Ordem do dia: réu preso (1) e liminar (2) antes de tudo; conferência urgente junto; despacho de hoje (3);
    // demais assinaturas (3–5); conferência comum (4); avisos por último (6).
    const agora: ItemAgora[] = [];
    for (const p of fila.slice(0, 20) as Pedido[]) {
      agora.push({
        k: `${p.prioridade}|1|${p.recebido}`,
        el: (
          <Tarefa
            key={`f-${p.recebido}-${p.processo}`}
            tom={p.cor === "urgente" ? "terra" : "ink"}
            badges={[{ txt: p.urgencia || "Assinatura", tom: p.cor === "urgente" ? "urgente" : undefined }, { txt: p.sistema }]}
            titulo={`Assinar: ${p.ato}`}
            meta={`Pedido por ${p.servidor} · ${p.processo} · ${p.recebido}`}
            acao={<div className="comp-topo"><BotaoAssinado recebido={p.recebido} processo={p.processo} ato={p.ato} /></div>}
          />
        ),
      });
    }
    for (const p of conferir.slice(0, 6)) {
      agora.push({ k: `${p.urgente ? 2 : 4}|2|${dataIso(p.em)}`, el: <ProvidenciaItem key={p.id} p={p} hoje={hoje} podeMover magistrado euNome={eu.nome} /> });
    }
    for (const d of despHoje) {
      agora.push({
        k: `3|0|${d.inicio}`,
        el: <Tarefa key={d.id} tom="azul" badges={[{ txt: `hoje, ${hora(d.inicio)}`, tom: "info" }, { txt: "despacho com advogado" }]} titulo={d.titulo} meta={d.processo ? `Processo ${d.processo}` : undefined} acao={<p className="sub" style={{ margin: 0 }}><Link href="/magistrado">Ver na área do magistrado</Link></p>} />,
      });
    }
    if (avisosPend.length) {
      agora.push({
        k: `6|9|z`,
        el: <Tarefa key="avisos" badges={[{ txt: `${avisosPend.length} aviso${avisosPend.length === 1 ? "" : "s"} a validar` }]} titulo={avisosPend.map((a) => `"${a.titulo}"`).join(" · ").slice(0, 120)} acao={<p className="sub" style={{ margin: 0 }}><Link href="/magistrado">Validar na área do magistrado</Link></p>} />,
      });
    }
    agora.sort((a, b) => a.k.localeCompare(b.k));

    return (
      <main className="pagina">
        <div className="mesa-topo">
          {cab("Tudo o que espera a sua decisão, na ordem.")}
          <ul className="mesa-chips">
            <li className={urgentes.length ? "terra" : ""}><b>{fila.length}</b>assinatura{fila.length === 1 ? "" : "s"}{urgentes.length ? ` (${urgentes.length} urgente${urgentes.length === 1 ? "" : "s"})` : ""}</li>
            <li className={conferir.length ? "verde" : ""}><b>{conferir.length}</b>para conferir</li>
            <li><b>{avisosPend.length}</b>aviso{avisosPend.length === 1 ? "" : "s"} a validar</li>
            <li className="azul"><b>{despHoje.length}</b>despacho{despHoje.length === 1 ? "" : "s"} hoje</li>
          </ul>
        </div>
        {erro}
        <div className="mesa-grid">
          <div className="mesa-main">
            <section aria-labelledby="ms-agora">
              <h2 id="ms-agora" className="sec">Agora — na ordem</h2>
              {agora.length === 0 && <Vazio tom="ok">Nada esperando a sua decisão. Bom sinal.</Vazio>}
              {agora.map((i) => i.el)}
            </section>
          </div>
          <aside className="mesa-lado">
            {pautaHoje.length > 0 && (
              <section aria-labelledby="ms-pauta">
                <h2 id="ms-pauta" className="sec">Pauta de hoje</h2>
                <div className="mesa-cartao azul">
                  <ul className="mesa-lista">
                    {pautaHoje.map((a) => <li key={a.id}><span>{a.title}</span><b className="tn">{hora(a.start.toISOString())}</b></li>)}
                  </ul>
                </div>
              </section>
            )}
            <UltimasInteracoes lista={provs} />
            <DeOndeVem texto="Fila de assinaturas, conferência de providências, avisos, despachos agendados, pauta e o canal — tudo o que já existe, reunido na ordem do que espera você." />
          </aside>
        </div>
      </main>
    );
  }

  /* ---------------- Mesa do servidor (e das chefias) ---------------- */
  const minhas = ordenarProv(provs.filter((p) => (p.para === eu.nome || p.responsavel === eu.nome) && comServidor(p)));
  const meuPreparo = preparo.filter((x) => x.prep.responsavel === eu.nome && x.prep.situacao !== "pronta");
  const paraHoje = minhas.filter((p) => p.urgente || (p.prazo && p.prazo <= hoje)).length;
  const filaSetor = provs.filter((p) => p.setorDestino && meusSetores.includes(p.setorDestino) && !p.responsavel && comServidor(p)).length;
  const pedidasPorMim = provs.filter((p) => p.por === eu.nome && aberta(p)).length;

  const agora: ItemAgora[] = minhas.map((p) => ({ k: chave(p.urgente, p.prazo, p.em), el: <ProvidenciaItem key={p.id} p={p} hoje={hoje} podeMover magistrado={false} mostrarPara={false} euNome={eu.nome} /> }));
  for (const x of meuPreparo) {
    agora.push({
      k: `${x.alerta ? 0 : 1}|${x.dia}|p`,
      el: <Tarefa key={x.prep.id} tom="azul" badges={[{ txt: x.alerta ? `audiência em ${x.diasFaltam} dia${x.diasFaltam === 1 ? "" : "s"}` : `audiência ${br(x.dia)}`, tom: x.alerta ? "urgente" : "info" }, { txt: "preparo" }]} titulo={x.aud.title} meta={x.aud.proc ? `Processo ${x.aud.proc}` : undefined} acao={<p className="sub" style={{ margin: 0 }}><Link href="/pauta/preparo">Abrir o preparo desta audiência</Link></p>} />,
    });
  }
  agora.sort((a, b) => a.k.localeCompare(b.k));

  let confChefia: React.ReactNode = null;
  let emConfN = 0, urgConf = 0;
  if (eu.chefia) {
    const confs = await seguro(listarConferencia());
    const emConf = aguardando(confs || null).map((p) => ({ id: p.id, recebido: p.recebido, urgencia: rotuloUrgencia(p.urgencia), urgente: /^🔴/.test(p.urgencia) || /preso|alvar|liminar|tutela|cgj|cnj/i.test(p.urgencia), ato: rotuloAto(p), sistema: rotuloSistema(p), processo: p.processo, nome: p.nome, obs: p.obs }));
    emConfN = emConf.length;
    urgConf = emConf.filter((c) => c.urgente).length;
    confChefia = emConf.length > 0 && (
      <section aria-labelledby="ms-conf">
        <h2 id="ms-conf" className="sec">Conferir antes da assinatura</h2>
        <ListaConferencia itens={emConf} />
      </section>
    );
  }

  return (
    <main className="pagina">
      <div className="mesa-topo">
        {cab(eu.chefia ? "As suas tarefas e a carga da Secretaria, numa página." : chefeContadoria ? "As suas tarefas e a carga da Contadoria, numa página." : "Tudo o que está com você, na ordem do que vence primeiro.")}
        <ul className="mesa-chips">
          {eu.chefia && <li className={urgConf ? "terra" : ""}><b>{emConfN}</b>para conferir{urgConf ? ` (${urgConf} urgente${urgConf === 1 ? "" : "s"})` : ""}</li>}
          <li className={paraHoje ? "terra" : ""}><b>{paraHoje}</b>para hoje</li>
          {!eu.chefia && <li><b>{minhas.length}</b>comigo</li>}
          <li><b>{filaSetor}</b>na fila do setor</li>
          <li className="verde"><b>{pedidasPorMim}</b>pedida{pedidasPorMim === 1 ? "" : "s"} por mim</li>
        </ul>
      </div>
      {erro}
      <div className="mesa-grid">
        <div className="mesa-main">
          {confChefia}
          <section aria-labelledby="ms-agora">
            <h2 id="ms-agora" className="sec">Agora — na ordem</h2>
            {agora.length === 0 && <Vazio tom="ok">Nada pendente com você. Bom sinal.</Vazio>}
            {agora.map((i) => i.el)}
          </section>
          <FilaDoSetor eu={eu} lista={provs} hoje={hoje} setores={meusSetores} />
          {eu.chefia && <QuadroCarga titulo="Secretaria" prefixo="Secretaria" provs={provs} fichas={fichas} hoje={hoje} />}
          {chefeContadoria && <QuadroCarga titulo="Contadoria" prefixo="Contadoria" provs={provs} fichas={fichas} hoje={hoje} />}
        </div>
        <aside className="mesa-lado">
          <MinhaSemana provs={minhas} preparo={meuPreparo} hoje={hoje} />
          <PedidasPorMim provs={provs} eu={eu} />
          <div className="mesa-cartao cinza">
            <b style={{ fontSize: 14 }}>Prazos e anotações pessoais</b>
            <p className="sub">Aqui entrariam lembretes e prazos que só você vê — fica para uma próxima rodada.</p>
          </div>
          <DeOndeVem texto="Nada para preencher: a mesa reúne as providências, a fila do setor, o preparo das audiências e os seus pedidos — que já existem no portal — e ordena por urgência e prazo. Para pedir uma providência, use a página Providências." />
        </aside>
      </div>
    </main>
  );
}
