import type { Audiencia, DiaPauta, TipoEvento } from "@/lib/dados";
import { TIPOS } from "@/lib/dados";
import { hm, hoursOf } from "@/lib/datas";
import { Agora } from "./Agora";

/** Distribui eventos em faixas para que compromissos simultâneos não se sobreponham. */
function emFaixas(auds: Audiencia[]) {
  const fimDaFaixa: number[] = [];
  const faixa = new Map<string, number>();
  for (const a of [...auds].sort((x, y) => x.start.getTime() - y.start.getTime())) {
    let f = fimDaFaixa.findIndex((fim) => fim <= a.start.getTime());
    if (f === -1) {
      f = fimDaFaixa.length;
      fimDaFaixa.push(0);
    }
    fimDaFaixa[f] = a.end.getTime();
    faixa.set(a.id, f);
  }
  return { faixa, total: Math.max(1, fimDaFaixa.length) };
}

export function estadoDe(a: Audiencia, agora: number) {
  if (a.end.getTime() <= agora) return "passou";
  if (a.start.getTime() <= agora) return "atual";
  return "futura";
}

export function Legenda({ tipos }: { tipos: TipoEvento[] }) {
  if (tipos.length < 2) return null;
  return (
    <div className="legenda" aria-label="Legenda">
      {tipos.map((t) => (
        <span key={t}>
          <i className={`ponto-tipo t-${t}`} aria-hidden="true" />
          {TIPOS[t]}
        </span>
      ))}
    </div>
  );
}

export function LinhaDoTempo({ dia }: { dia: DiaPauta }) {
  const auds = dia.audiencias;
  let ini = 8;
  let fim = 18;
  for (const a of auds) {
    ini = Math.min(ini, Math.floor(hoursOf(a.start)));
    fim = Math.max(fim, Math.ceil(hoursOf(a.end)));
  }
  const horas = Array.from({ length: fim - ini }, (_, i) => ini + i);
  const pos = (h: number) => ((h - ini) / (fim - ini)) * 100;
  const agora = Date.now();
  const { faixa, total } = emFaixas(auds);
  const ALT = 56;
  const TOPO = 34;
  const altura = TOPO + total * (ALT + 6) + 10;
  const tipos = [...new Set(auds.map((a) => a.tipo))];

  return (
    <div className="tl-wrap">
      {dia.rotulos.length > 0 && (
        <div className="tl-rotulos">
          {dia.rotulos.map((r) => (
            <span className="etq" key={r}>{r}</span>
          ))}
        </div>
      )}
      <div className="tl" style={{ height: altura }} role="img" aria-label={`Pauta: ${auds.length} compromisso(s)`}>
        {horas.map((h) => (
          <div key={h} className="tl-hora" style={{ left: `${pos(h)}%` }}>
            <span className="tn">{h}h</span>
          </div>
        ))}
        {auds.length === 0 && <div className="tl-vazia">Dia livre: nenhuma audiência marcada.</div>}
        {auds.map((a) => {
          const s = pos(hoursOf(a.start));
          const e = pos(hoursOf(a.end));
          const estado = estadoDe(a, agora);
          const f = faixa.get(a.id) || 0;
          return (
            <div
              key={a.id}
              className={`tl-bloco t-${a.tipo} ${estado}`}
              style={{
                left: `calc(${s}% + 2px)`,
                width: `calc(${Math.max(e - s, 2.5)}% - 4px)`,
                top: TOPO + f * (ALT + 6),
                height: ALT,
              }}
              title={`${hm(a.start)}–${hm(a.end)}  ${a.title}${a.proc ? "  " + a.proc : ""}`}
            >
              <div className="h tn">{hm(a.start)}</div>
              <div className="t">{a.title}</div>
            </div>
          );
        })}
        <Agora ini={ini} fim={fim} />
      </div>
      <Legenda tipos={tipos} />
    </div>
  );
}

const ROTULO_ESTADO: Record<string, string> = { passou: "Encerrada", atual: "Agora" };

/** Lista do dia: horário, compromisso, processo e situação. */
export function AgendaDia({ dia, destacarProxima = true }: { dia: DiaPauta; destacarProxima?: boolean }) {
  const agora = Date.now();
  const proxima = dia.audiencias.find((a) => a.start.getTime() > agora);
  if (dia.audiencias.length === 0) return null;
  return (
    <ol className="agenda">
      {dia.audiencias.map((a) => {
        const estado = estadoDe(a, agora);
        const ehProxima = destacarProxima && proxima?.id === a.id;
        return (
          <li key={a.id} className={`agenda-item ${estado} ${ehProxima ? "proxima" : ""}`}>
            <span className="agenda-h tn">
              {hm(a.start)}
              <small>{hm(a.end)}</small>
            </span>
            <i className={`agenda-barra t-${a.tipo}`} aria-hidden="true" />
            <span className="agenda-txt">
              <span className="agenda-t">{a.title}</span>
              {a.proc && <span className="proc">{a.proc}</span>}
            </span>
            <span className={`agenda-st st-${ehProxima ? "proxima" : estado}`}>
              {ehProxima ? "Próxima" : ROTULO_ESTADO[estado] || ""}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
