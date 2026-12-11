import Link from "next/link";
import type { Providencia } from "@/lib/providencias";
import { Vazio } from "@/components/Vazio";
import { FormProvidencia, ProvidenciaItem } from "@/components/Providencias";
import { LinhaProv } from "@/components/LinhaProv";

const dataIso = (s: string) => s.replace(/^(\d{2})\/(\d{2})\/(\d{4})(.*)$/, "$3-$2-$1$4");
const comServidor = (p: Providencia) => p.situacao === "pendente" || p.situacao === "andamento" || p.situacao === "aguardando" || p.situacao === "ajuste";
const aberta = (p: Providencia) => comServidor(p) || p.situacao === "cumprida";
const recentes = (l: Providencia[], n: number) => l.filter((p) => !aberta(p)).sort((a, b) => dataIso(b.alteradoEm || b.em).localeCompare(dataIso(a.alteradoEm || a.em))).slice(0, n);
const ordenar = (l: Providencia[]) =>
  [...l].sort((a, b) =>
    Number(b.situacao === "ajuste") - Number(a.situacao === "ajuste") ||
    Number(b.urgente) - Number(a.urgente) ||
    (a.prazo || "9999").localeCompare(b.prazo || "9999") ||
    dataIso(a.em).localeCompare(dataIso(b.em)),
  );
const destinoDe = (p: Providencia) => p.para || `Setor: ${p.setorDestino}`;

type Eu = { nome: string; magistrado: boolean; chefia: boolean };

/** Fila do setor: pedidos dirigidos a um setor do usuário, ainda sem responsável. Quem puder, assume. */
export function FilaDoSetor({ eu, lista, hoje, setores }: { eu: Eu; lista: Providencia[]; hoje: string; setores: string[] }) {
  if (!setores.length) return null;
  const fila = ordenar(lista.filter((p) => p.setorDestino && setores.includes(p.setorDestino) && !p.responsavel && comServidor(p)));
  const comColegas = ordenar(lista.filter((p) => p.setorDestino && setores.includes(p.setorDestino) && p.responsavel && p.responsavel !== eu.nome && comServidor(p)));
  return (
    <section aria-labelledby="fs-ab">
      <h2 id="fs-ab" className="sec">Fila do meu setor</h2>
      <p className="sub">Pedidos feitos ao seu setor, ainda sem responsável. Quando alguém assume, o pedido sai da fila dos demais.</p>
      {fila.length === 0 && <Vazio tom="ok">Nenhum pedido aguardando no seu setor.</Vazio>}
      {fila.length > 0 && (
        <div className="pv-caixa" style={{ borderTop: "3px solid var(--ink)" }}>
          {fila.map((p) => <LinhaProv key={p.id} p={p} hoje={hoje} euNome={eu.nome} podeAssumir />)}
        </div>
      )}
      {comColegas.length > 0 && (
        <details className="prov-hist">
          <summary>Assumidas por colegas do setor ({comColegas.length})</summary>
          <div className="pv-caixa">
            {comColegas.map((p) => <LinhaProv key={p.id} p={p} hoje={hoje} euNome={eu.nome} />)}
          </div>
        </details>
      )}
    </section>
  );
}

/** Lista do colaborador: o que pediram a ele (direto ou porque assumiu na fila do setor). */
export function ProvidenciasRecebidas({ eu, lista, hoje, titulo = "Em aberto" }: { eu: Eu; lista: Providencia[]; hoje: string; titulo?: string }) {
  const minhas = lista.filter((p) => p.para === eu.nome || p.responsavel === eu.nome);
  const abertas = ordenar(minhas.filter(comServidor));
  const conferencia = minhas.filter((p) => p.situacao === "cumprida");
  const feitas = recentes(minhas, 15);
  return (
    <>
      <section aria-labelledby="rc-ab">
        <h2 id="rc-ab" className="sec">{titulo}</h2>
        {abertas.length === 0 && <Vazio tom="ok">Nenhuma providência pendente para você.</Vazio>}
        {abertas.map((p) => <ProvidenciaItem key={p.id} p={p} hoje={hoje} podeMover magistrado={false} mostrarPara={false} euNome={eu.nome} />)}
      </section>
      {conferencia.length > 0 && (
        <section aria-labelledby="rc-cf">
          <h2 id="rc-cf" className="sec">Cumpridas, aguardando conferência</h2>
          {conferencia.map((p) => <ProvidenciaItem key={p.id} p={p} hoje={hoje} podeMover magistrado={false} mostrarPara={false} euNome={eu.nome} />)}
        </section>
      )}
      {feitas.length > 0 && (
        <section aria-labelledby="rc-ft">
          <h2 id="rc-ft" className="sec">Finalizadas e canceladas</h2>
          {feitas.map((p) => <ProvidenciaItem key={p.id} p={p} hoje={hoje} podeMover magistrado={false} mostrarPara={false} euNome={eu.nome} />)}
        </section>
      )}
    </>
  );
}

/** Painel de quem pede: juiz (vê todas) ou quem pediu (vê as suas). */
export function ProvidenciasPedidas({ eu, lista, equipe, setores = [], juizes = [], hoje, filtro, rota, comForm = true }: { eu: Eu; lista: Providencia[]; equipe: string[]; setores?: string[]; juizes?: string[]; hoje: string; filtro: string; rota: string; comForm?: boolean }) {
  const minhas = eu.magistrado ? lista : lista.filter((p) => p.por === eu.nome);
  const pode = (p: Providencia) => eu.magistrado || p.por === eu.nome;
  const base = filtro ? minhas.filter((p) => destinoDe(p) === filtro) : minhas;
  const conferir = base.filter((p) => p.situacao === "cumprida").sort((a, b) => dataIso(a.alteradoEm).localeCompare(dataIso(b.alteradoEm)));
  const abertas = ordenar(base.filter(comServidor));
  const feitas = recentes(base, 30);
  const porDestino = new Map<string, number>();
  minhas.filter(aberta).forEach((p) => porDestino.set(destinoDe(p), (porDestino.get(destinoDe(p)) || 0) + 1));
  return (
    <>
      {comForm && (
        <details className="comp-novo">
          <summary className="btn btn-principal">Nova providência</summary>
          <FormProvidencia equipe={equipe} setores={setores} juizes={juizes} />
        </details>
      )}

      {porDestino.size > 0 && (
        <nav className="prov-filtro" aria-label="Filtrar por destinatário">
          <Link href={rota} aria-current={!filtro ? "page" : undefined}>Todos</Link>
          {[...porDestino.entries()].sort((a, b) => a[0].localeCompare(b[0], "pt-BR")).map(([n, q]) => (
            <Link key={n} href={`${rota}?para=${encodeURIComponent(n)}`} aria-current={filtro === n ? "page" : undefined}>
              {n.startsWith("Setor: ") ? n.replace("Setor: ", "") : n.split(" ")[0]} <b className="tn">{q}</b>
            </Link>
          ))}
        </nav>
      )}

      <section aria-labelledby="pd-cf">
        <h2 id="pd-cf" className="sec">Para conferir{filtro ? ` – ${filtro}` : ""}</h2>
        {conferir.length === 0 && <Vazio tom="ok">Nada aguardando conferência.</Vazio>}
        {conferir.map((p) => <ProvidenciaItem key={p.id} p={p} hoje={hoje} podeMover={false} magistrado={pode(p)} equipe={equipe} euNome={eu.nome} />)}
      </section>

      <section aria-labelledby="pd-ab">
        <h2 id="pd-ab" className="sec">Com a equipe{filtro ? ` – ${filtro}` : ""}</h2>
        {abertas.length === 0 && <Vazio tom="ok">Nenhuma providência pendente com a equipe.</Vazio>}
        {abertas.map((p) => (
          <ProvidenciaItem key={p.id} p={p} hoje={hoje} podeMover={p.para === eu.nome || p.responsavel === eu.nome} magistrado={pode(p)} equipe={equipe} euNome={eu.nome} />
        ))}
      </section>

      {feitas.length > 0 && (
        <section aria-labelledby="pd-ft">
          <h2 id="pd-ft" className="sec">Finalizadas e canceladas (últimas 30)</h2>
          {feitas.map((p) => <ProvidenciaItem key={p.id} p={p} hoje={hoje} podeMover={false} magistrado={pode(p)} equipe={equipe} euNome={eu.nome} />)}
        </section>
      )}
    </>
  );
}
