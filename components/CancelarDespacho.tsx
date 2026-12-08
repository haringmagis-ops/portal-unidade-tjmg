"use client";
import { startTransition, useActionState, useRef, useState } from "react";

type Estado = { ok?: boolean; erro?: string };

/** Botão de cancelar despacho, com confirmação. Com `pedirMotivo`, o juiz pode escrever o motivo (vai no e-mail ao advogado). */
export function CancelarDespacho({
  id,
  acao,
  pedirMotivo = false,
  rotulo = "Cancelar despacho",
}: {
  id: string;
  acao: (s: Estado, f: FormData) => Promise<Estado>;
  pedirMotivo?: boolean;
  rotulo?: string;
}) {
  const [estado, enviar, enviando] = useActionState<Estado, FormData>(acao, {});
  const [confirmando, setConfirmando] = useState(false);
  const motivo = useRef<HTMLInputElement>(null);
  if (estado.ok) return <span className="assin-ok">Despacho cancelado.</span>;
  return (
    <span className="cancel-desp">
      {!confirmando ? (
        <button type="button" className="btn-texto perigo" onClick={() => setConfirmando(true)}>{rotulo}</button>
      ) : (
        <span className="cancel-desp-conf">
          {pedirMotivo && <input ref={motivo} className="ent" placeholder="Motivo (opcional, vai no e-mail ao advogado)" maxLength={300} />}
          <button
            type="button"
            className="btn btn-linha btn-p perigo"
            disabled={enviando}
            onClick={() => {
              const f = new FormData();
              f.set("id", id);
              if (motivo.current?.value) f.set("motivo", motivo.current.value);
              startTransition(() => enviar(f));
            }}
          >
            {enviando ? "Cancelando…" : "Confirmar cancelamento"}
          </button>
          <button type="button" className="btn-texto" onClick={() => setConfirmando(false)} disabled={enviando}>Voltar</button>
        </span>
      )}
      {estado.erro && <span className="erro" role="alert">{estado.erro}</span>}
    </span>
  );
}
