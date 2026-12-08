"use client";
import { useState } from "react";
import { EVENTOS, ROTULO_TIPO, type Evento, type TipoDia } from "@/lib/calendario";

const doDia = (todos: Evento[], d: string) => todos.filter((e) => d >= e.inicio && d <= (e.fim || e.inicio));

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const SEMANA = ["D", "S", "T", "Q", "Q", "S", "S"];
const PRIORIDADE: TipoDia[] = ["feriado", "municipal", "suspensao", "recesso", "plantao"];

const p2 = (n: number) => String(n).padStart(2, "0");
const ymd = (a: number, m: number, d: number) => `${a}-${p2(m + 1)}-${p2(d)}`;
const ddmm = (s: string) => `${s.slice(8, 10)}/${s.slice(5, 7)}`;

export type FeriasCal = { nome: string; inicio: string; fim: string; substituto: string };
export type AnivCal = { nome: string; dia: number; mes: number };

export function Calendario({ hoje, ferias = [], aniversarios = [], extras = [] }: { hoje: string; ferias?: FeriasCal[]; aniversarios?: AnivCal[]; extras?: Evento[] }) {
  const todos = [...EVENTOS, ...extras];
  const [sel, setSel] = useState(hoje);
  const foraEm = (d: string) => ferias.filter((f) => d >= f.inicio && d <= f.fim);
  const anivEm = (d: string) => aniversarios.filter((a) => a.mes === Number(d.slice(5, 7)) && a.dia === Number(d.slice(8, 10)));
  const [ano0, mes0] = hoje.split("-").map(Number);
  const [ref, setRef] = useState({ a: ano0, m: mes0 - 1 });
  const ir = (d: number) => setRef(({ a, m }) => ({ a: a + Math.floor((m + d) / 12), m: (((m + d) % 12) + 12) % 12 }));

  const primeiro = new Date(Date.UTC(ref.a, ref.m, 1)).getUTCDay();
  const dias = new Date(Date.UTC(ref.a, ref.m + 1, 0)).getUTCDate();
  const celulas: (number | null)[] = [...Array(primeiro).fill(null), ...Array.from({ length: dias }, (_, i) => i + 1)];
  while (celulas.length % 7) celulas.push(null);

  const iniMes = ymd(ref.a, ref.m, 1);
  const fimMes = ymd(ref.a, ref.m, dias);
  const doMes = todos.filter((e) => e.inicio <= fimMes && (e.fim || e.inicio) >= iniMes).sort((x, y) => x.inicio.localeCompare(y.inicio));
  const tipos = new Set(doMes.map((e) => e.tipo));
  const anivMes = aniversarios.filter((a) => a.mes === ref.m + 1).sort((x, y) => x.dia - y.dia);

  return (
    <div className="cal">
      <div className="cal-topo">
        <button type="button" onClick={() => ir(-1)} aria-label="Mês anterior">‹</button>
        <b>{MESES[ref.m][0].toUpperCase() + MESES[ref.m].slice(1)} de {ref.a}</b>
        <button type="button" onClick={() => ir(1)} aria-label="Próximo mês">›</button>
      </div>
      <div className="cal-grade" role="grid" aria-label={`Calendário de ${MESES[ref.m]} de ${ref.a}`}>
        {SEMANA.map((s, i) => <span key={i} className="cal-sem" aria-hidden="true">{s}</span>)}
        {celulas.map((d, i) => {
          if (!d) return <span key={i} />;
          const k = ymd(ref.a, ref.m, d);
          const ev = doDia(todos, k);
          const tipo = PRIORIDADE.find((t) => ev.some((e) => e.tipo === t));
          const plantao = ev.some((e) => e.tipo === "plantao");
          const fds = i % 7 === 0 || i % 7 === 6;
          const nFora = foraEm(k).length;
          const aniv = anivEm(k);
          return (
            <button
              type="button"
              key={i}
              role="gridcell"
              aria-selected={k === sel}
              className={["cal-dia", tipo ? `c-${tipo}` : "", plantao ? "c-plant" : "", fds ? "fds" : "", k === hoje ? "hoje" : "", k === sel ? "sel" : ""].join(" ")}
              title={[...ev.map((e) => e.nome), ...aniv.map((a) => `Aniversário de ${a.nome}`)].join(" · ") || undefined}
              aria-label={`${d}${ev.length ? ": " + ev.map((e) => e.nome).join(", ") : ""}${nFora ? `; ${nFora} de férias` : ""}${aniv.length ? `; aniversário de ${aniv.map((a) => a.nome).join(", ")}` : ""}`}
              onClick={() => setSel(k)}
            >
              {d}
              {nFora > 0 && <i className="cal-fer" aria-hidden="true" />}
              {aniv.length > 0 && <i className="cal-aniv" aria-hidden="true">🎂</i>}
            </button>
          );
        })}
      </div>
      <DiaSelecionado todos={todos} d={sel} fora={foraEm(sel)} aniv={anivEm(sel)} />
      <ul className="cal-lista">
        {doMes.length === 0 && anivMes.length === 0 && <li className="muted">Sem feriados nem plantões neste mês.</li>}
        {doMes.map((e) => (
          <li key={e.inicio + e.nome}>
            <i className={`cal-mk c-${e.tipo}`} aria-hidden="true" />
            <b className="tn">{e.fim && e.fim !== e.inicio ? `${ddmm(e.inicio)} a ${ddmm(e.fim)}` : ddmm(e.inicio)}</b> {e.nome}
          </li>
        ))}
        {anivMes.map((a) => (
          <li key={"a" + a.dia + a.nome} className="cal-li-aniv">
            <span className="cal-mk-aniv" aria-hidden="true">🎂</span>
            <b className="tn">{p2(a.dia)}/{p2(ref.m + 1)}</b> Aniversário de {a.nome}
          </li>
        ))}
      </ul>
      {tipos.size > 0 && (
        <p className="cal-leg">
          {PRIORIDADE.filter((t) => tipos.has(t)).map((t) => (
            <span key={t}><i className={`cal-mk c-${t}`} aria-hidden="true" />{ROTULO_TIPO[t]}</span>
          ))}
        </p>
      )}
    </div>
  );
}

const SEMANA_LONGA = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];

function DiaSelecionado({ d, fora, aniv, todos }: { d: string; fora: FeriasCal[]; aniv: AnivCal[]; todos: Evento[] }) {
  const ev = doDia(todos, d);
  const dt = new Date(d + "T12:00:00Z");
  return (
    <div className="cal-dia-info" aria-live="polite">
      <b>{SEMANA_LONGA[dt.getUTCDay()]}, {ddmm(d)}</b>
      {ev.map((e) => (
        <span key={e.nome} className="cal-info-ev"><i className={`cal-mk c-${e.tipo}`} aria-hidden="true" />{e.nome}</span>
      ))}
      {aniv.map((a) => (
        <span key={a.nome} className="cal-info-ev cal-info-aniv"><span aria-hidden="true">🎂</span> Aniversário de <b>{a.nome}</b></span>
      ))}
      {fora.length === 0 ? (
        <span className="muted">Ninguém de férias neste dia.</span>
      ) : (
        <ul>
          {fora.map((f) => (
            <li key={f.nome + f.inicio}>
              <b>{f.nome}</b> · férias até {ddmm(f.fim)}
              {f.substituto && <span className="muted"> · responde {f.substituto.split(";").map((x) => x.trim()).filter(Boolean).join(", ")}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
