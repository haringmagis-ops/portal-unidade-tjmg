import { getUnidade } from "@/lib/unidade";

/** Selo da unidade: sigla em azul gov.br. */
export function Monograma({ size = 38, claro = false, sigla = "TJ" }: { size?: number; claro?: boolean; sigla?: string }) {
  const fundo = claro ? "#FFFFFF" : "#1351B4";
  const cor = claro ? "#071D41" : "#FFFFFF";
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className="monograma">
      <rect x="0" y="0" width="40" height="40" rx="4" fill={fundo} />
      <text
        x="20"
        y="25.5"
        textAnchor="middle"
        fontFamily="Raleway, system-ui, sans-serif"
        fontWeight="800"
        fontSize={sigla.length > 2 ? "12" : "15"}
        fill={cor}
      >
        {sigla}
      </text>
    </svg>
  );
}

export async function Marca({ subtitulo = true, claro = false }: { subtitulo?: boolean; claro?: boolean }) {
  const u = await getUnidade();
  return (
    <span className={`marca ${claro ? "marca-clara" : ""}`}>
      <Monograma claro={claro} sigla={u.sigla} />
      <span className="marca-txt">
        <span className="marca-nome">{u.nomeCurto}</span>
        {subtitulo && <span className="marca-sub">Portal dos Servidores</span>}
      </span>
    </span>
  );
}
