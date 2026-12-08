"use client";
import { startTransition, useActionState } from "react";
import Link from "next/link";
import { registrarNumeros, type EstadoNumeros } from "./acao";

const ROTULOS: [string, string][] = [
  ["casosNovos", "Casos novos (no mês)"],
  ["julgados", "Julgados (no mês)"],
  ["baixados", "Baixados (no mês)"],
  ["pendentes", "Pendentes (fim do mês)"],
  ["suspensos", "Suspensos e arq. prov."],
  ["pendentesLiquidos", "Pendentes líquidos"],
  ["conclusosDecisao", "Conclusos p/ decisão"],
  ["conclusosJulgamento", "Conclusos p/ julgamento"],
];

export function FormNumeros({ inicial }: { inicial: Record<string, string> }) {
  const [estado, acao, enviando] = useActionState<EstadoNumeros, FormData>(registrarNumeros, {});
  return (
    <form
      className="pedido num-form"
      onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); startTransition(() => acao(fd)); }}
    >
      <label className="campo">
        <span className="rot">Mês de referência (aaaa-mm)</span>
        <input name="mes" className="ent" defaultValue={inicial.mes || ""} placeholder="2026-11" required />
      </label>
      <div className="num-campos">
        {ROTULOS.map(([k, r]) => (
          <label key={k} className="campo">
            <span className="rot">{r}</span>
            <input name={k} className="ent tn" inputMode="numeric" defaultValue={inicial[k] || ""} required />
          </label>
        ))}
      </div>
      <div className="pedido-rodape">
        <span aria-live="polite" id="resultado-numeros">
          {estado.ok ? `Gravado: ${estado.mes}${estado.atualizado ? " (atualizado)" : ""}.` : estado.erro ? <span className="erro">{estado.erro}</span> : ""}
        </span>
        <button type="submit" className="btn btn-principal" disabled={enviando}>{enviando ? "Gravando…" : "Salvar números"}</button>
      </div>
      {estado.ok && <p><Link href="/numeros">Ver a página de números</Link></p>}
    </form>
  );
}
