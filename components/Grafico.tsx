/** Gráficos simples em SVG (linhas ou barras agrupadas), desenhados no servidor. */

type Serie = { nome: string; cor: string; valores: number[] };

const fmt = (n: number) => n.toLocaleString("pt-BR");

function escala(min: number, max: number, passos = 4) {
  if (min === max) { min = min - 1; max = max + 1; }
  const bruto = (max - min) / passos;
  const pot = Math.pow(10, Math.floor(Math.log10(bruto)));
  const passo = [1, 2, 2.5, 5, 10].map((f) => f * pot).find((p) => p >= bruto) || bruto;
  const ini = Math.floor(min / passo) * passo;
  const fim = Math.ceil(max / passo) * passo;
  const ticks: number[] = [];
  for (let v = ini; v <= fim + passo / 2; v += passo) ticks.push(Math.round(v));
  return { ini, fim, ticks };
}

export function Grafico({
  rotulos,
  series,
  tipo,
  zero = tipo === "barras",
  titulo,
  altura = 260,
}: {
  rotulos: string[];
  series: Serie[];
  tipo: "linha" | "barras";
  zero?: boolean;
  titulo: string;
  altura?: number;
}) {
  const W = 960, H = altura, ml = 52, mr = 14, mt = 14, mb = 34;
  const todos = series.flatMap((s) => s.valores);
  const { ini, fim, ticks } = escala(zero ? 0 : Math.min(...todos), Math.max(...todos));
  const n = rotulos.length;
  const largura = W - ml - mr, alt = H - mt - mb;
  const slot = largura / n;
  const x = (i: number) => ml + slot * i + slot / 2;
  const y = (v: number) => mt + alt - ((v - ini) / (fim - ini)) * alt;
  const passoRotulo = n > 16 ? 2 : 1;

  return (
    <figure className="grafico">
      <figcaption className="grafico-titulo">
        <span>{titulo}</span>
        <span className="grafico-legenda">
          {series.map((s) => (
            <span key={s.nome}><i style={{ background: s.cor }} />{s.nome}</span>
          ))}
        </span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={titulo}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={ml} x2={W - mr} y1={y(t)} y2={y(t)} className="g-grade" />
            <text x={ml - 8} y={y(t) + 4} className="g-eixo" textAnchor="end">{fmt(t)}</text>
          </g>
        ))}
        {rotulos.map((r, i) =>
          i % passoRotulo === (n - 1) % passoRotulo ? (
            <text key={r} x={x(i)} y={H - 12} className="g-eixo" textAnchor="middle">{r}</text>
          ) : null,
        )}
        {tipo === "barras"
          ? series.map((s, k) => {
              const bw = Math.min(14, (slot * 0.78) / series.length);
              const off = (k - (series.length - 1) / 2) * bw;
              return s.valores.map((v, i) => (
                <rect key={`${k}-${i}`} x={x(i) + off - bw / 2 + 0.5} width={bw - 1} y={y(v)} height={Math.max(0, y(ini) - y(v))} fill={s.cor} rx={1.5}>
                  <title>{`${rotulos[i]} · ${s.nome}: ${fmt(v)}`}</title>
                </rect>
              ));
            })
          : series.map((s, k) => (
              <g key={k}>
                <polyline points={s.valores.map((v, i) => `${x(i)},${y(v)}`).join(" ")} fill="none" stroke={s.cor} strokeWidth={2.2} strokeLinejoin="round" />
                {s.valores.map((v, i) => (
                  <circle key={i} cx={x(i)} cy={y(v)} r={i === n - 1 ? 4 : 2.6} fill={s.cor}>
                    <title>{`${rotulos[i]} · ${s.nome}: ${fmt(v)}`}</title>
                  </circle>
                ))}
                <text x={x(n - 1)} y={y(s.valores[n - 1]) - 9} className="g-ultimo" textAnchor="end" fill={s.cor}>
                  {fmt(s.valores[n - 1])}
                </text>
              </g>
            ))}
      </svg>
    </figure>
  );
}
