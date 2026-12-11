"use client";
import { startTransition, useActionState, useRef } from "react";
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
      <span aria-live="polite" className="tn">{enviando ? "Salvando…" : estado.erro || ""}</span>
    </div>
  );
}
