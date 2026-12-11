"use client";
import { startTransition, useActionState, useRef, useState } from "react";
import { equipeEvento, type EstadoProv } from "@/app/(portal)/providencias/acao";

/** Botão "pedir para acompanhar" de um evento de que a pessoa não participa. */
export function PedirAcompanhar({ id, nome }: { id: string; nome: string }) {
  const [estado, acao, enviando] = useActionState<EstadoProv, FormData>(equipeEvento, {});
  const enviar = () => {
    const f = new FormData();
    f.set("id", id);
    f.set("op", "acompanhar");
    startTransition(() => acao(f));
  };
  if (estado.ok) return <span className="pv-evento-btn pedir" aria-live="polite">{nome} — pedido enviado ✓</span>;
  return (
    <button type="button" className="pv-evento-btn pedir" disabled={enviando} onClick={enviar} title="Quem criou o evento, a chefia ou o juiz aprovam">
      {nome} — pedir para acompanhar{estado.erro ? ` (${estado.erro})` : ""}
    </button>
  );
}

/** Equipe do evento (lógica de projeto): quem gerencia atrela, retira e decide os pedidos. */
export function EquipeEvento({ id, criadoPor, equipe, pedidos, gerencia, nomes }: { id: string; criadoPor: string; equipe: string[]; pedidos: string[]; gerencia: boolean; nomes: string[] }) {
  const [estado, acao, enviando] = useActionState<EstadoProv, FormData>(equipeEvento, {});
  const sel = useRef<HTMLSelectElement>(null);
  const mandar = (op: string, quem: string, acaoEq?: string) => {
    const f = new FormData();
    f.set("id", id);
    f.set("op", op);
    f.set("quem", quem);
    if (acaoEq) f.set("acaoEq", acaoEq);
    startTransition(() => acao(f));
  };
  return (
    <div className="pv-equipe" aria-label="Equipe do evento">
      <span>Equipe:</span>
      {equipe.map((n) => (
        <span key={n} className="nome">
          {n.split(" ").slice(0, 2).join(" ")}{n === criadoPor ? " · criou" : ""}
          {gerencia && n !== criadoPor && (
            <button type="button" aria-label={`Retirar ${n}`} disabled={enviando} onClick={() => mandar("equipe", n, "retirar")}>✕</button>
          )}
        </span>
      ))}
      {gerencia && (
        <>
          <select ref={sel} className="ent" style={{ padding: "2px 8px", fontSize: 12, width: "auto" }} defaultValue="" aria-label="Atrelar servidor">
            <option value="" disabled>+ atrelar…</option>
            {nomes.filter((n) => !equipe.includes(n)).map((n) => <option key={n}>{n}</option>)}
          </select>
          <button type="button" className="btn btn-linha btn-p" disabled={enviando} onClick={() => sel.current?.value && mandar("equipe", sel.current.value, "incluir")}>Atrelar</button>
        </>
      )}
      {gerencia && pedidos.map((n) => (
        <span key={n} className="nome" style={{ background: "#FDF6E7", color: "#8a6d1a" }}>
          {n.split(" ").slice(0, 2).join(" ")} pediu
          <button type="button" aria-label={`Aprovar ${n}`} disabled={enviando} onClick={() => mandar("aprovar", n)} style={{ color: "var(--c-verde)" }}>✓</button>
          <button type="button" aria-label={`Recusar ${n}`} disabled={enviando} onClick={() => mandar("recusar", n)}>✕</button>
        </span>
      ))}
      {gerencia && <BotaoArquivar enviando={enviando} aoConfirmar={() => mandar("encerrar", "")} />}
      <span aria-live="polite" className="tn">{enviando ? "Salvando…" : estado.erro || ""}</span>
    </div>
  );
}

/** Arquivar o evento quando ele passar: dois cliques (o segundo confirma). Nada é apagado — o evento
 *  sai da faixa e fica guardado em "Eventos passados e arquivados", com as providências no histórico. */
function BotaoArquivar({ enviando, aoConfirmar }: { enviando: boolean; aoConfirmar: () => void }) {
  const [confirma, setConfirma] = useState(false);
  if (!confirma) {
    return <button type="button" className="btn btn-linha btn-p" disabled={enviando} onClick={() => setConfirma(true)} title="O evento sai da faixa, mas fica arquivado; nada é apagado">Arquivar evento</button>;
  }
  return (
    <span className="nome" style={{ background: "#FBEAE7" }}>
      arquivar?
      <button type="button" aria-label="Confirmar arquivamento" disabled={enviando} onClick={aoConfirmar} style={{ color: "var(--c-verde)" }}>✓</button>
      <button type="button" aria-label="Cancelar" disabled={enviando} onClick={() => setConfirma(false)}>✕</button>
    </span>
  );
}
