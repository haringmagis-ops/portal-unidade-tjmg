"use client";
import { useEffect, useState } from "react";

const fmt = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" });

function agora() {
  const s = fmt.format(new Date());
  const [h, m] = s.split(":").map(Number);
  return { s, h: h + m / 60 };
}

/** Linha vermelha da hora atual; atualiza a cada 30 s. */
export function Agora({ ini, fim }: { ini: number; fim: number }) {
  const [t, setT] = useState<{ s: string; h: number } | null>(null);
  useEffect(() => {
    setT(agora());
    const id = setInterval(() => setT(agora()), 30000);
    return () => clearInterval(id);
  }, []);
  if (!t || t.h < ini || t.h > fim) return null;
  const left = ((t.h - ini) / (fim - ini)) * 100;
  const lado = left > 88 ? { right: 6, left: "auto" } : {};
  return (
    <div className="tl-agora" style={{ left: `${left}%` }} aria-hidden="true">
      <span className="tn" style={lado}>agora {t.s}</span>
    </div>
  );
}
