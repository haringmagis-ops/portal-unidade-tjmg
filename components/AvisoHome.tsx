"use client";
import { useState } from "react";
import TextoAviso from "./TextoAviso";
import { IconeAbaixo } from "./icones";

/** Aviso da página inicial: o título abre e fecha o texto. */
export function AvisoHome({
  data,
  categoria,
  titulo,
  texto,
  naoLido,
  abertoInicial,
  children,
}: {
  data: string;
  categoria?: string;
  titulo: string;
  texto: string;
  naoLido: boolean;
  abertoInicial: boolean;
  children?: React.ReactNode;
}) {
  const [aberto, setAberto] = useState(abertoInicial);
  return (
    <article className={"av" + (aberto ? " aberto" : "")}>
      <div className="av-meta tn">
        {naoLido && <span className="av-novo" title="Você ainda não reagiu a este aviso" />}
        {data}
        {categoria && categoria !== "Informativo" && <span className="aviso-cat">{categoria}</span>}
      </div>
      {texto ? (
        <button type="button" className="av-t" aria-expanded={aberto} onClick={() => setAberto((v) => !v)}>
          <span>{titulo}</span>
          <IconeAbaixo size={16} />
        </button>
      ) : (
        <div className="av-t">{titulo}</div>
      )}
      {texto && aberto && <TextoAviso texto={texto} />}
      {children}
    </article>
  );
}
