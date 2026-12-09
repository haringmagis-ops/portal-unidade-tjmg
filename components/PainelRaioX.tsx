"use client";
import { useEffect, useRef, useState } from "react";
import { atribuirProcessos, marcarFeito } from "@/app/(portal)/raio-x/acao";

/**
 * Painel do Raio-X num iframe (srcdoc gerado no servidor a partir de lib/raiox-painel.ts).
 * O iframe pede: altura, ir (rolar a página), toast, feito e atribuir; aqui se chamam as ações do servidor.
 */
export function PainelRaioX({ srcDoc, rodada }: { srcDoc: string; rodada: string }) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [altura, setAltura] = useState(1600);
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined;
    const toast = (m: string) => { setAviso(m); clearTimeout(t); t = setTimeout(() => setAviso(""), 4200); };
    const ouvir = async (e: MessageEvent) => {
      const f = ref.current;
      if (!f || e.source !== f.contentWindow || !e.data || typeof e.data !== "object") return;
      const d = e.data as { rx?: string; [k: string]: unknown };
      if (d.rx === "ir") window.scrollTo({ top: f.getBoundingClientRect().top + window.scrollY + (Number(d.y) || 0) - 70, behavior: "smooth" });
      else if (d.rx === "toast") toast(String(d.m || ""));
      else if (d.rx === "feito") {
        const r = await marcarFeito(rodada, String(d.k), !!d.v);
        if (r.erro) toast(r.erro);
      } else if (d.rx === "atribuir") {
        const r = await atribuirProcessos(rodada, (d.chaves as string[]) || [], String(d.para || ""), String(d.prazo || ""), !!d.urg, String(d.obs || ""))
          .catch(() => ({ erro: "Não foi possível criar as providências agora." }));
        f.contentWindow?.postMessage({ rx: "atribuido", ...r }, "*");
      }
    };
    window.addEventListener("message", ouvir);
    // Altura: o iframe (srcdoc) é da mesma origem; mede a altura do conteúdo com frequência (cobre carga, recolher e filtros).
    const medir = () => {
      const b = ref.current?.contentDocument?.body;
      const alt = b ? Math.ceil(b.getBoundingClientRect().height) : 0;
      if (alt > 100) setAltura((a) => (Math.abs(a - alt - 16) > 2 ? alt + 16 : a));
    };
    const iv = setInterval(medir, 600);
    medir();
    return () => { window.removeEventListener("message", ouvir); clearTimeout(t); clearInterval(iv); };
  }, [rodada]);

  return (
    <>
      <iframe ref={ref} srcDoc={srcDoc} aria-label="Painel do Raio-X da comarca" className="rx-frame" style={{ height: altura }} />
      <div className={`rx-toast ${aviso ? "on" : ""}`} role="status" aria-live="polite">{aviso}</div>
    </>
  );
}
