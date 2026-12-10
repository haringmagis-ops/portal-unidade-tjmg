import type { Metadata } from "next";
import { requireUser } from "@/lib/user";
import { perfil } from "@/lib/papel";
import { nomesEquipe } from "@/lib/tarefas";
import { setoresDe, setoresProvidencia } from "@/lib/pessoas";
import { aberta, getProvidencias, type Providencia } from "@/lib/providencias";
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
      <ul className="sp-lista">
        {eventos.map((e, i) => (
          <li key={i}>
            <span>
              <b>{e.por || "—"}</b> {VERBO[e.situacao] || e.situacao} &quot;{e.titulo}&quot;
              {e.nota && e.nota !== "Pedido criado" ? <span className="muted"> — {e.nota.slice(0, 90)}{e.nota.length > 90 ? "…" : ""}</span> : null}
              <span className="muted tn"> · {e.em}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function Providencias({ searchParams }: { searchParams: Promise<{ para?: string }> }) {
  const u = await requireUser();
  const [eu, lista, equipe, setores, meusSetores, sp] = await Promise.all([
    perfil(u),
    seguro(getProvidencias()),
    nomesEquipe(),
    setoresProvidencia(),
    setoresDe(u.email),
    searchParams,
  ]);
  const hoje = ymd();
  const erro = !lista && <Vazio tom="erro">Não foi possível ler as providências agora. Tente de novo em alguns minutos.</Vazio>;
  const destinos = new Set([...(equipe || []).map((n) => n), ...setores.map((s) => `Setor: ${s}`)]);
  const filtro = sp.para && destinos.has(sp.para) ? sp.para : "";

  if (eu.magistrado) {
    const todas = lista || [];
    const abertas = todas.filter(aberta);
    const semResp = abertas.filter((p) => p.setorDestino && !p.responsavel && p.situacao !== "cumprida").length;
    const urgentes = abertas.filter((p) => p.urgente).length;
    const conferir = abertas.filter((p) => p.situacao === "cumprida").length;
    return (
      <main className="pagina">
        <div>
          <h1 className="titulo-sm">Providências</h1>
          <p className="sub">
            O canal de providências da comarca: qualquer servidor pede, a um colaborador ou a um setor inteiro; quem assume
            fica responsável, cada pedido vira uma conversa e você vê tudo por aqui.
          </p>
        </div>
        <ul className="mag-resumo">
          <li><b className="tn">{abertas.length}</b> em aberto</li>
          <li className={semResp ? "alerta" : ""}><b className="tn">{semResp}</b> sem responsável</li>
          <li className={urgentes ? "alerta" : ""}><b className="tn">{urgentes}</b> urgente{urgentes === 1 ? "" : "s"}</li>
          <li><b className="tn">{conferir}</b> para conferir</li>
        </ul>
        {erro}
        <ProvidenciasPedidas eu={eu} lista={todas} equipe={equipe} setores={setores} hoje={hoje} filtro={filtro} rota="/providencias" />
        <UltimasInteracoes lista={todas} />
      </main>
    );
  }

  return (
    <main className="pagina">
      <div>
        <h1 className="titulo-sm">Providências</h1>
        <p className="sub">
          O canal de providências da comarca. Peça a um colaborador ou a um setor inteiro; acompanhe o que pediram a você e
          a fila do seu setor. Toda movimentação fica no histórico e é vista por quem pediu e pelo juiz.
        </p>
      </div>
      {erro}
      <FilaDoSetor eu={eu} lista={lista || []} hoje={hoje} setores={meusSetores} />
      <ProvidenciasRecebidas eu={eu} lista={lista || []} hoje={hoje} titulo="Para mim" />
      <h2 className="sec">Pedidas por mim</h2>
      <ProvidenciasPedidas eu={eu} lista={lista || []} equipe={equipe} setores={setores} hoje={hoje} filtro={filtro} rota="/providencias" />
    </main>
  );
}
