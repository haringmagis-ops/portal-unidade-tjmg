"use client";
import { startTransition, useActionState, useEffect, useRef } from "react";
import { mudarNota, type EstadoNota } from "@/app/(portal)/mesa/acao";

export type NotaView = { id: string; em: string; texto: string; prazo: string; feita: boolean };

const br = (d: string) => (d ? `${d.slice(8, 10)}/${d.slice(5, 7)}` : "");

/** Prazos e anotações pessoais — o diário de cada um na Minha mesa. Só o dono vê. */
export function NotasPessoais({ notas, hoje }: { notas: NotaView[]; hoje: string }) {
  const [estado, acao, ocupado] = useActionState<EstadoNota, FormData>(mudarNota, {});
  const form = useRef<HTMLFormElement>(null);
  const ultimo = useRef(0);
  useEffect(() => {
    if (estado.ok && estado.vez && estado.vez !== ultimo.current) {
      ultimo.current = estado.vez;
      form.current?.reset();
    }
  }, [estado]);
  const enviar = (op: "alternar" | "apagar", id: string) => {
    const f = new FormData();
    f.set("op", op);
    f.set("id", id);
    startTransition(() => acao(f));
  };
  const abertas = [...notas].filter((n) => !n.feita).sort((a, b) => (a.prazo || "9999-99-99").localeCompare(b.prazo || "9999-99-99"));
  const feitas = notas.filter((n) => n.feita);
  return (
    <div className="mesa-cartao">
      <b style={{ fontSize: 14 }}>Prazos e anotações pessoais</b>
      <p className="sub" style={{ margin: "2px 0 10px" }}>Só você vê — um diário rápido da sua mesa.</p>
      <ul className="mesa-lista">
        {abertas.map((n) => (
          <li key={n.id}>
            <span>
              <button type="button" className="nota-check" aria-label={`Marcar "${n.texto.slice(0, 40)}" como feita`} disabled={ocupado} onClick={() => enviar("alternar", n.id)} />
              {n.texto}
            </span>
            {n.prazo && (
              <span className={`tn ${n.prazo <= hoje ? "nota-vence" : "muted"}`}>
                {n.prazo < hoje ? `venceu ${br(n.prazo)}` : n.prazo === hoje ? "hoje" : br(n.prazo)}
              </span>
            )}
          </li>
        ))}
        {abertas.length === 0 && <li><span className="muted" style={{ fontSize: 13 }}>Nenhuma anotação pendente.</span></li>}
      </ul>
      {feitas.length > 0 && (
        <details className="prov-hist" style={{ marginTop: 8 }}>
          <summary>Feitas ({feitas.length})</summary>
          <ul className="mesa-lista" style={{ marginTop: 8 }}>
            {feitas.map((n) => (
              <li key={n.id}>
                <span style={{ textDecoration: "line-through", color: "var(--slate)" }}>{n.texto}</span>
                <span style={{ display: "flex", gap: 10, whiteSpace: "nowrap" }}>
                  <button type="button" className="btn-texto" disabled={ocupado} onClick={() => enviar("alternar", n.id)}>Reabrir</button>
                  <button type="button" className="btn-texto perigo" disabled={ocupado} onClick={() => enviar("apagar", n.id)}>Apagar</button>
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
      <form
        ref={form}
        className="nota-form"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          f.set("op", "criar");
          startTransition(() => acao(f));
        }}
      >
        <input name="texto" className="ent" maxLength={500} placeholder="Nova anotação ou prazo…" required />
        <div className="nota-form-linha">
          <input type="date" name="prazo" className="ent" aria-label="Prazo (opcional)" />
          <button type="submit" className="btn btn-principal btn-p" disabled={ocupado}>{ocupado ? "Salvando…" : "Guardar"}</button>
        </div>
      </form>
      <p className="comp-msg" aria-live="polite">{estado.erro ? <span className="erro">{estado.erro}</span> : null}</p>
    </div>
  );
}
