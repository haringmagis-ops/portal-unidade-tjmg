"use client";
import { useState, useTransition } from "react";
import { reagirAviso } from "@/app/(portal)/avisos/reagir";

const EMOJIS: [string, string, string][] = [
  ["coracao", "❤️", "Coração"],
  ["aplausos", "👏", "Aplausos"],
  ["joia", "👍", "Joia"],
  ["surpresa", "😮", "Surpresa"],
];

type Estado = Record<string, { n: number; nomes: string[]; meu: boolean }>;

export function Reacoes({ aviso, inicial, eu }: { aviso: string; inicial: Estado; eu: string }) {
  const [est, setEst] = useState<Estado>(inicial);
  const [erro, setErro] = useState("");
  const [, iniciar] = useTransition();
  const clicar = (k: string) => {
    const antes = est;
    const a = est[k];
    const nomes = a.meu ? a.nomes.filter((n, i) => !(n === eu && i === a.nomes.lastIndexOf(eu))) : [...a.nomes, eu];
    setEst({ ...est, [k]: { n: a.n + (a.meu ? -1 : 1), nomes, meu: !a.meu } });
    setErro("");
    iniciar(async () => {
      const r = await reagirAviso(aviso, k);
      if (!r.ok) {
        setEst(antes);
        setErro(r.erro || "Não foi possível registrar.");
      }
    });
  };
  const pessoas = new Set(Object.values(est).flatMap((x) => x.nomes)).size;
  return (
    <div className="reacoes">
      {EMOJIS.map(([k, e, nome]) => {
        const a = est[k];
        const quem = a.nomes.length ? `${nome}: ${a.nomes.join(", ")}` : nome;
        return (
          <button key={k} type="button" className={`reacao ${a.meu ? "minha" : ""}`} onClick={() => clicar(k)} title={quem} aria-pressed={a.meu} aria-label={`${nome}${a.n ? `, ${a.n}` : ""}`}>
            <span aria-hidden="true">{e}</span>
            {a.n > 0 && <span className="tn">{a.n}</span>}
          </button>
        );
      })}
      {pessoas > 0 && <span className="reacoes-alcance muted">{pessoas} {pessoas === 1 ? "pessoa reagiu" : "pessoas reagiram"}</span>}
      {erro && <span className="erro" role="alert">{erro}</span>}
    </div>
  );
}
