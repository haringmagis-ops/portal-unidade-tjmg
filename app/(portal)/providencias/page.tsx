import type { Metadata } from "next";
import "../mesa/mesa.css";
import { requireUser } from "@/lib/user";
import { perfil } from "@/lib/papel";
import { nomesEquipe, nomesJuizes } from "@/lib/tarefas";
import { setoresDe, setoresProvidencia } from "@/lib/pessoas";
import { aberta, comServidor, getProvidencias, type Providencia } from "@/lib/providencias";
import { ymd } from "@/lib/datas";
import { seguro } from "@/lib/seguro";
import { Vazio } from "@/components/Vazio";
import { FilaDoSetor, ProvidenciasPedidas, ProvidenciasRecebidas } from "@/components/PainelProvidencias";

export const metadata: Metadata = { title: "Providências" };

const VERBO: Record<string, string> = {
  pendente: "pediu",
  andamento: "marcou em andamento",
  cumprida: "marcou como cumprida",
  ajuste: "reabriu para ajuste",
  finalizada: "finalizou",
  cancelada: "cancelou",
  editada: "editou o pedido",
  assumida: "assumiu",
  "comentário": "comentou em",
  devolvida: "devolveu ao setor",
};

/** Feed do magistrado: tudo o que aconteceu no canal, mais recente primeiro. */
function UltimasInteracoes({ lista }: { lista: Providencia[] }) {
  const iso = (s: string) => s.replace(/^(\d{2})\/(\d{2})\/(\d{4})(.*)$/, "$3-$2-$1$4");
  const eventos = lista
    .flatMap((p) => p.historico.map((h) => ({ ...h, titulo: p.descricao.slice(0, 70) + (p.descricao.length > 70 ? "…" : ""), processo: p.processo })))
    .sort((a, b) => iso(b.em).localeCompare(iso(a.em)))
    .slice(0, 12);
  if (!eventos.length) return null;
  return (
    <section aria-labelledby="ult-int">
      <h2 id="ult-int" className="sec">Últimas interações no canal</h2>
      <div className="mesa-cartao">
        <ul className="mesa-lista mesa-feed">
          {eventos.map((e, i) => (
            <li key={i}>
              <b>{e.por || "—"}</b> {VERBO[e.situacao] || e.situacao} &quot;{e.titulo}&quot;
              {e.nota && e.nota !== "Pedido criado" ? <span> — {e.nota.slice(0, 90)}{e.nota.length > 90 ? "…" : ""}</span> : null}
              <span className="tn"> · {e.em}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default async function Providencias({ searchParams }: { searchParams: Promise<{ para?: string }> }) {
  const u = await requireUser();
  const [eu, lista, equipe, setores, juizes, meusSetores, sp] = await Promise.all([
    perfil(u),
    seguro(getProvidencias()),
    nomesEquipe(),
    setoresProvidencia(),
    nomesJuizes(),
    setoresDe(u.email),
    searchParams,
  ]);
  const hoje = ymd();
  const erro = !lista && <Vazio tom="erro">Não foi possível ler as providências agora. Tente de novo em alguns minutos.</Vazio>;
  const destinos = new Set([...(equipe || []).map((n) => n), ...juizes, ...setores.map((s) => `Setor: ${s}`)]);
  const filtro = sp.para && destinos.has(sp.para) ? sp.para : "";

  if (eu.magistrado) {
    const todas = lista || [];
    const abertas = todas.filter(aberta);
    const semResp = abertas.filter((p) => p.setorDestino && !p.responsavel && p.situacao !== "cumprida").length;
    const urgentes = abertas.filter((p) => p.urgente).length;
    const conferir = abertas.filter((p) => p.situacao === "cumprida").length;
    return (
      <main className="pagina">
        <div className="mesa-topo">
          <div>
            <h1 className="titulo-sm">Providências</h1>
            <p className="sub">
              O canal de providências da comarca: qualquer servidor pede, a um colaborador ou a um setor inteiro; quem assume
              fica responsável, cada pedido vira uma conversa e você vê tudo por aqui.
            </p>
          </div>
          <ul className="mesa-chips">
            <li><b>{abertas.length}</b>em aberto</li>
            <li className={semResp ? "terra" : ""}><b>{semResp}</b>sem responsável</li>
            <li className={urgentes ? "terra" : ""}><b>{urgentes}</b>urgente{urgentes === 1 ? "" : "s"}</li>
            <li className={conferir ? "verde" : ""}><b>{conferir}</b>para conferir</li>
          </ul>
        </div>
        {erro}
        <div className="mesa-main">
          <ProvidenciasPedidas eu={eu} lista={todas} equipe={equipe} setores={setores} juizes={juizes} hoje={hoje} filtro={filtro} rota="/providencias" />
          <UltimasInteracoes lista={todas} />
        </div>
      </main>
    );
  }

  const l = lista || [];
  const filaSetorN = l.filter((p) => p.setorDestino && meusSetores.includes(p.setorDestino) && !p.responsavel && comServidor(p)).length;
  const paraMim = l.filter((p) => (p.para === eu.nome || p.responsavel === eu.nome) && comServidor(p)).length;
  const minhasPedidas = l.filter((p) => p.por === eu.nome && aberta(p)).length;
  return (
    <main className="pagina">
      <div className="mesa-topo">
        <div>
          <h1 className="titulo-sm">Providências</h1>
          <p className="sub">
            O canal de providências da comarca. Peça a um colaborador ou a um setor inteiro; acompanhe o que pediram a você e
            a fila do seu setor. Toda movimentação fica no histórico e é vista por quem pediu e pelo juiz.
          </p>
        </div>
        <ul className="mesa-chips">
          <li className={filaSetorN ? "terra" : ""}><b>{filaSetorN}</b>na fila do setor</li>
          <li><b>{paraMim}</b>para mim</li>
          <li className="verde"><b>{minhasPedidas}</b>pedida{minhasPedidas === 1 ? "" : "s"} por mim</li>
        </ul>
      </div>
      {erro}
      <div className="mesa-main">
        <FilaDoSetor eu={eu} lista={l} hoje={hoje} setores={meusSetores} />
        <ProvidenciasRecebidas eu={eu} lista={l} hoje={hoje} titulo="Para mim" />
        <section aria-labelledby="pm-tit">
          <h2 id="pm-tit" className="sec">Pedidas por mim</h2>
        </section>
        <ProvidenciasPedidas eu={eu} lista={l} equipe={equipe} setores={setores} juizes={juizes} hoje={hoje} filtro={filtro} rota="/providencias" />
      </div>
    </main>
  );
}
