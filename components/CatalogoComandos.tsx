"use client";
import { startTransition, useActionState, useRef } from "react";
import { mudarCatalogo, type EstadoAssin } from "@/app/(portal)/magistrado/acao";

/** Catálogo de comandos das providências: o juiz inclui e retira, na hora. */
export function CatalogoComandos({ comandos }: { comandos: string[] }) {
  const [estado, acao, enviando] = useActionState<EstadoAssin, FormData>(mudarCatalogo, {});
  const campo = useRef<HTMLInputElement>(null);
  const mandar = (op: "incluir" | "retirar", nome: string) => {
    if (!nome) return;
    const f = new FormData();
    f.set("op", op);
    f.set("nome", nome);
    startTransition(() => acao(f));
    if (op === "incluir" && campo.current) campo.current.value = "";
  };
  return (
    <div className="mesa-cartao">
      <div className="pv-pills">
        {comandos.map((c) => (
          <span key={c} className="pv-pill" style={{ cursor: "default", display: "inline-flex", gap: 8, alignItems: "center" }}>
            {c}
            <button type="button" aria-label={`Retirar ${c}`} disabled={enviando} onClick={() => mandar("retirar", c)}
              style={{ border: 0, background: "none", color: "var(--terra)", fontWeight: 800, cursor: "pointer", padding: 0 }}>✕</button>
          </span>
        ))}
        <span className="pv-pill" style={{ cursor: "default", color: "var(--slate)" }}>Outro — fixo</span>
      </div>
      <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
        <input ref={campo} className="ent" maxLength={80} placeholder="novo comando…" style={{ flex: 1 }} />
        <button type="button" className="btn btn-principal btn-p" disabled={enviando} onClick={() => mandar("incluir", campo.current?.value.trim() || "")}>+ Adicionar</button>
      </div>
      <p className="sub" style={{ margin: "8px 0 0" }} aria-live="polite">
        {enviando ? "Salvando…" : estado.erro ? <span className="erro">{estado.erro}</span> : estado.ok ? <span className="ok">Catálogo atualizado.</span> : "Retirar não apaga nada: as providências antigas guardam o comando; ele só sai da lista dos próximos pedidos."}
      </p>
    </div>
  );
}
