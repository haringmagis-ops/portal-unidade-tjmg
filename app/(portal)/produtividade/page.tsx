import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/user";
import { paineisProdutividade } from "@/lib/papel";
import { monthName } from "@/lib/datas";
import { Vazio } from "@/components/Vazio";
import { Grafico } from "@/components/Grafico";
import { getProdutividadeGabinete, planilhaGabinete, TIPOS, type Mes } from "@/lib/produtividade";

export const metadata: Metadata = { title: "Produtividade" };
export const dynamic = "force-dynamic";

type Painel = "gabinete" | "secretaria" | "oficiais";
const NOMES: Record<Painel, string> = { gabinete: "Gabinete", secretaria: "Secretaria", oficiais: "Oficiais de justiça" };
const QUEM: Record<Painel, string> = {
  gabinete: "o juiz e o assessor do juiz",
  secretaria: "o juiz, a Chefe de Secretaria e o assessor do juiz",
  oficiais: "o juiz, a Chefe de Contadoria e o assessor do juiz",
};
const fmt = (n: number) => n.toLocaleString("pt-BR");
const curtoMes = (m: number) => monthName(m).slice(0, 3);
type Chave = "tipo" | "sis" | "just" | "resp";
const METRICAS: [Chave, string][] = [["tipo", "Tipo de documento"], ["sis", "Sistema"], ["just", "Justiça"], ["resp", "Servidor"]];
const mapa = (m: Mes, c: Chave): Record<string, number> =>
  c === "resp" ? Object.fromEntries(Object.entries(m.resp).map(([k, v]) => [k, v.total])) : m[c];
function somar(lista: Record<string, number>[]) {
  const out: Record<string, number> = {};
  for (const o of lista) for (const [k, v] of Object.entries(o)) out[k] = (out[k] || 0) + v;
  return out;
}
const COR: Record<string, string> = { "Decisão": "#2F5D4C", "Despacho": "#2E4F7A", "Sentença": "#8E2F24" };

function Gabinete({ meses, mesSel, geradoEm, duplicadas, avisos, link }: { meses: Mes[]; mesSel: Mes; geradoEm: string; duplicadas: number; avisos: string[]; link: string }) {
  const ult = meses[meses.length - 1];
  const ant = meses[meses.length - 2];
  const ano = meses.reduce((a, m) => a + m.total, 0);
  const completos = meses.slice(0, -1);
  const media = completos.length ? Math.round(completos.reduce((a, m) => a + m.total, 0) / completos.length) : 0;
  const idx = meses.indexOf(mesSel);
  const tres = meses.slice(Math.max(0, idx - 2), idx + 1);
  const pessoas = Object.keys(meses.reduce((o, m) => Object.assign(o, m.resp), {} as Record<string, unknown>));
  const totalPessoa = (p: string) => meses.reduce((a, m) => a + (m.resp[p]?.total || 0), 0);
  const linhas = pessoas
    .map((p) => ({ p, sel: mesSel.resp[p], tres: tres.map((m) => m.resp[p]?.total || 0), ano: totalPessoa(p) }))
    .filter((l) => l.ano > 0)
    .sort((a, b) => (b.sel?.total || 0) - (a.sel?.total || 0) || b.ano - a.ano);
  const conferir = meses.filter((m) => m.semTipo || m.foraDoMes || m.dataInvalida);

  return (
    <>
      <ul className="prod-kpis">
        <li><span>{monthName(ult.mes)} (até hoje)</span><b className="tn">{fmt(ult.total)}</b><small>{ult.tipo["Sentença"] || 0} sentenças</small></li>
        <li><span>{ant ? monthName(ant.mes) : "Mês anterior"}</span><b className="tn">{ant ? fmt(ant.total) : "–"}</b><small>{ant ? `${ant.tipo["Sentença"] || 0} sentenças` : ""}</small></li>
        <li><span>Total no ano</span><b className="tn">{fmt(ano)}</b><small>desde {monthName(meses[0].mes).toLowerCase()}</small></li>
        <li><span>Média por mês</span><b className="tn">{fmt(media)}</b><small>{completos.length} meses completos</small></li>
      </ul>

      <section className="painel prod-sec" aria-labelledby="g-tot">
        <div className="painel-topo"><h2 id="g-tot">Totais por métrica</h2><span className="muted">{monthName(mesSel.mes)} e ano inteiro (escolha o mês abaixo)</span></div>
        <div className="prod-metricas">
          {METRICAS.map(([chave, titulo]) => {
            const doMes = mapa(mesSel, chave);
            const noAno = somar(meses.map((m) => mapa(m, chave)));
            const nomes = Object.keys(noAno).sort((a, b) => (doMes[b] || 0) - (doMes[a] || 0) || noAno[b] - noAno[a]);
            return (
              <div key={chave} className="prod-metrica">
                <h3>{titulo}</h3>
                <table className="prod-mini">
                  <thead><tr><th scope="col"><span className="sr-only">{titulo}</span></th><th scope="col" className="num">{curtoMes(mesSel.mes)}</th><th scope="col" className="num">Ano</th></tr></thead>
                  <tbody>
                    {nomes.map((n) => (
                      <tr key={n}><th scope="row">{n}</th><td className="num tn">{fmt(doMes[n] || 0)}</td><td className="num tn">{fmt(noAno[n])}</td></tr>
                    ))}
                  </tbody>
                  <tfoot><tr><th scope="row">Total</th><td className="num tn">{fmt(mesSel.total)}</td><td className="num tn">{fmt(ano)}</td></tr></tfoot>
                </table>
              </div>
            );
          })}
        </div>
      </section>

      <section className="painel prod-sec" aria-labelledby="g-mes">
        <div className="painel-topo"><h2 id="g-mes">Minutas por mês</h2><span className="muted">decisões, despachos e sentenças</span></div>
        <Grafico
          tipo="barras"
          titulo="Minutas por mês e tipo"
          rotulos={meses.map((m) => curtoMes(m.mes))}
          series={TIPOS.map((t) => ({ nome: t, cor: COR[t], valores: meses.map((m) => m.tipo[t] || 0) }))}
        />
        <div className="tabela-rolar">
          <table className="tabela prod-tab">
            <thead><tr><th scope="col">Mês</th>{TIPOS.map((t) => <th key={t} scope="col" className="num">{t}</th>)}<th scope="col" className="num">Outros / sem tipo</th><th scope="col" className="num">Total</th></tr></thead>
            <tbody>
              {meses.map((m) => (
                <tr key={m.aba} className={m === mesSel ? "sel" : ""}>
                  <th scope="row"><Link href={`/produtividade?painel=gabinete&mes=${m.mes}`}>{monthName(m.mes)}</Link></th>
                  {TIPOS.map((t) => <td key={t} className="num tn">{fmt(m.tipo[t] || 0)}</td>)}
                  <td className="num tn">{fmt((m.tipo["Outros"] || 0) + (m.tipo["Sem tipo"] || 0))}</td>
                  <td className="num tn"><b>{fmt(m.total)}</b></td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">Total</th>
                {TIPOS.map((t) => <td key={t} className="num tn">{fmt(meses.reduce((a, m) => a + (m.tipo[t] || 0), 0))}</td>)}
                <td className="num tn">{fmt(meses.reduce((a, m) => a + (m.tipo["Outros"] || 0) + (m.tipo["Sem tipo"] || 0), 0))}</td>
                <td className="num tn"><b>{fmt(ano)}</b></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      <section className="painel prod-sec" aria-labelledby="g-resp">
        <div className="painel-topo">
          <h2 id="g-resp">Por responsável · {monthName(mesSel.mes)}</h2>
          <form action="/produtividade" className="prod-mes">
            <input type="hidden" name="painel" value="gabinete" />
            <label htmlFor="prod-mes" className="sr-only">Mês</label>
            <select id="prod-mes" name="mes" className="ent" defaultValue={mesSel.mes}>
              {meses.map((m) => <option key={m.mes} value={m.mes}>{monthName(m.mes)}</option>)}
            </select>
            <button className="btn btn-linha" type="submit">Ver</button>
          </form>
        </div>
        <div className="tabela-rolar">
          <table className="tabela prod-tab">
            <thead>
              <tr>
                <th scope="col">Responsável</th>
                {TIPOS.map((t) => <th key={t} scope="col" className="num">{t}</th>)}
                <th scope="col" className="num">No mês</th>
                {tres.slice(0, -1).map((m) => <th key={m.mes} scope="col" className="num muted">{curtoMes(m.mes)}</th>)}
                <th scope="col" className="num">No ano</th>
              </tr>
            </thead>
            <tbody>
              {linhas.map((l) => (
                <tr key={l.p}>
                  <th scope="row">{l.p}</th>
                  {TIPOS.map((t) => <td key={t} className="num tn">{l.sel ? fmt(l.sel[t] || 0) : "–"}</td>)}
                  <td className="num tn"><b>{l.sel ? fmt(l.sel.total) : "–"}</b></td>
                  {l.tres.slice(0, -1).map((v, i) => <td key={i} className="num tn muted">{fmt(v)}</td>)}
                  <td className="num tn">{fmt(l.ano)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">Total</th>
                {TIPOS.map((t) => <td key={t} className="num tn">{fmt(mesSel.tipo[t] || 0)}</td>)}
                <td className="num tn"><b>{fmt(mesSel.total)}</b></td>
                {tres.slice(0, -1).map((m) => <td key={m.mes} className="num tn muted">{fmt(m.total)}</td>)}
                <td className="num tn">{fmt(ano)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      <section className="painel prod-sec" aria-labelledby="g-conf">
        <div className="painel-topo"><h2 id="g-conf">Conferência dos dados</h2></div>
        <p className="prod-nota">Os números saem das próprias linhas da planilha, aba por aba, e não de totais digitados. O que aparece abaixo pode distorcer a contagem e vale corrigir na planilha.</p>
        <ul className="prod-conf">
          {conferir.map((m) => (
            <li key={m.aba}>
              <b>{monthName(m.mes)}:</b>{" "}
              {[m.semTipo && `${m.semTipo} sem tipo de documento`, m.foraDoMes && `${m.foraDoMes} com data de outro mês`, m.dataInvalida && `${m.dataInvalida} sem data ou com data digitada errado`].filter(Boolean).join("; ")}.
            </li>
          ))}
          {duplicadas > 0 && <li><b>Repetidas:</b> {duplicadas} linhas com o mesmo processo, tipo e data (ainda contadas no total).</li>}
          {avisos.map((a) => <li key={a}>{a}</li>)}
          {conferir.length === 0 && duplicadas === 0 && avisos.length === 0 && <li>Nada a conferir.</li>}
        </ul>
        <p className="muted prod-fonte">
          Fonte: <a href={link} target="_blank" rel="noreferrer">planilha de produtividade do gabinete</a> · lido em {geradoEm} (atualiza a cada 10 minutos).
        </p>
      </section>
    </>
  );
}

export default async function Produtividade({ searchParams }: { searchParams: Promise<{ painel?: string; mes?: string }> }) {
  const u = await requireUser();
  const pode = await paineisProdutividade(u);
  const permitidos = (Object.keys(NOMES) as Painel[]).filter((p) => pode[p]);
  if (!permitidos.length) {
    return (
      <main className="pagina">
        <h1 className="titulo-sm">Produtividade</h1>
        <Vazio>Os painéis de produtividade são restritos ao juiz e às chefias.</Vazio>
      </main>
    );
  }
  const sp = await searchParams;
  const painel: Painel = permitidos.includes(sp.painel as Painel) ? (sp.painel as Painel) : permitidos[0];
  const r = painel === "gabinete" ? await getProdutividadeGabinete() : null;
  const semPlanilha = r === "sem-planilha";
  const dados = r && r !== "sem-planilha" ? r : null;
  const link = await planilhaGabinete();
  const meses = dados?.meses.filter((m) => m.total > 0) || [];
  const mesSel = meses.find((m) => m.mes === Number(sp.mes)) || meses[meses.length - 1];

  return (
    <main className="pagina">
      <div>
        <h1 className="titulo-sm">Produtividade</h1>
        <p className="sub">Painel de {NOMES[painel].toLowerCase()}: só {QUEM[painel]} veem esta página.</p>
      </div>
      {permitidos.length > 1 && (
        <nav className="pes-abas prod-abas" aria-label="Painéis">
          {permitidos.map((p) => (
            <Link key={p} href={`/produtividade?painel=${p}`} className={p === painel ? "ativa" : ""} aria-current={p === painel ? "page" : undefined}>{NOMES[p]}</Link>
          ))}
        </nav>
      )}
      {painel === "gabinete" && semPlanilha && <Vazio>Para ligar este painel, informe na aba <b>Unidade</b> da planilha o campo <b>Planilha de produtividade do gabinete</b> (link da planilha de controle de minutas, uma aba por mês).</Vazio>}
      {painel === "gabinete" && !semPlanilha && !dados && <Vazio tom="erro">Não foi possível ler a planilha de produtividade agora. Tente de novo em instantes.</Vazio>}
      {painel === "gabinete" && dados && mesSel && (
        <Gabinete meses={meses} mesSel={mesSel} geradoEm={dados.geradoEm} duplicadas={dados.duplicadas} avisos={dados.avisos} link={link} />
      )}
      {painel !== "gabinete" && (
        <Vazio>O painel de produtividade {painel === "secretaria" ? "da Secretaria" : "dos oficiais de justiça"} está em preparação. Quando ficar pronto, aparece aqui só para {QUEM[painel]}.</Vazio>
      )}
    </main>
  );
}
