import { getUnidade } from "@/lib/unidade";

/** Selo da unidade: sigla em serifa dentro de um quadrado com filete verde. */
export function Monograma({ size = 38, claro = false, sigla = "TJ" }: { size?: number; claro?: boolean; sigla?: string }) {
  const cor = claro ? "#E9E4DA" : "#2F5D4C";
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className="monograma">
      <rect x="0.75" y="0.75" width="38.5" height="38.5" fill="none" stroke={cor} strokeWidth="1.5" />
      <text
        x="20"
        y="25.5"
        textAnchor="middle"
        fontFamily="Newsreader, 'Newsreader Variable', Georgia, serif"
        fontWeight="500"
        fontSize={sigla.length > 2 ? "13" : "17"}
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
