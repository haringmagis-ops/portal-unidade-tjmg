"use client";
import { useState } from "react";

// Textos longos aparecem recolhidos; um clique amplia e outro recolhe.
const LIMITE = 260;

export default function TextoAviso({ texto }: { texto: string }) {
  const longo = texto.length > LIMITE || texto.split("\n").length > 5;
  const [aberto, setAberto] = useState(false);

  if (!longo) return <p className="aviso-txt">{texto}</p>;

  const alternar = () => setAberto((v) => !v);
  return (
    <div
      className={"aviso-txt aviso-longo" + (aberto ? " aberto" : "")}
      role="button"
      tabIndex={0}
      aria-expanded={aberto}
      title={aberto ? "Clique para recolher" : "Clique para ler tudo"}
      onClick={alternar}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); alternar(); }
      }}
    >
      <p>{texto}</p>
      <span className="aviso-mais">{aberto ? "Recolher" : "Ler tudo"}</span>
    </div>
  );
}
