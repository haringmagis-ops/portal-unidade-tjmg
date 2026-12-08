"use client";
import { startTransition, useActionState, useState } from "react";
import { enviarPrioridades, type EstadoOAB } from "./acao";
import { IconeCheck } from "@/components/icones";

const NIVEIS = [
  { v: "1", r: "Baixa" },
  { v: "2", r: "Moderada" },
  { v: "3", r: "Alta" },
  { v: "4", r: "Muito alta" },
  { v: "5", r: "Crítica" },
];

type Props = { nomeInicial: string; email: string; legais: string[]; multipla: boolean; fechaEm: string };

export function FormOAB(p: Props) {
  const [estado, acao, enviando] = useActionState<EstadoOAB, FormData>(enviarPrioridades, {});
  const [qtd, setQtd] = useState(1);

  if (estado.ok && estado.resumo) {
    return (
      <section className="pedido-ok" aria-live="polite">
        <span className="pedido-ok-ic"><IconeCheck size={26} /></span>
        <h2>Prioridades enviadas</h2>
        <p>O gabinete recebeu {estado.resumo.length === 1 ? "o processo" : `os ${estado.resumo.length} processos`}:</p>
        <ul className="oab-resumo">
          {estado.resumo.map((r) => (
            <li key={r.numero}>
              <span className="proc-inline">{r.numero}</span>
              <span className={`nivel n${r.urgencia}`}>Urgência {r.urgencia}</span>
            </li>
          ))}
        </ul>
        <p className="muted">Registrado em nome de {p.email}.</p>
      </section>
    );
  }

  return (
    <form
      className="pedido"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const dados = new FormData(e.currentTarget);
        startTransition(() => acao(dados));
      }}
    >
      <div className="campo-duplo">
        <label className="campo">
          <span className="rot">Nome completo</span>
          <input name="nome" className="ent" autoComplete="name" defaultValue={p.nomeInicial} required />
        </label>
        <label className="campo">
          <span className="rot">OAB (seccional e número)</span>
          <input name="oab" className="ent" placeholder="Ex.: MG 123.456" required />
        </label>
      </div>

      {[0, 1, 2].slice(0, qtd).map((i) => (
        <BlocoProcesso key={i} i={i} legais={p.legais} multipla={p.multipla} />
      ))}

      {qtd < 3 && (
        <button type="button" className="btn btn-linha oab-mais" onClick={() => setQtd(qtd + 1)}>
          + Adicionar {qtd === 1 ? "segundo" : "terceiro"} processo
        </button>
      )}

      {estado.erro && <div className="erro" role="alert">{estado.erro}</div>}

      <div className="pedido-enviar">
        <span className="muted">Envio aberto até {p.fechaEm}.</span>
        <button type="submit" className="btn btn-principal" disabled={enviando}>
          {enviando ? "Enviando…" : "Enviar prioridades"}
        </button>
      </div>
    </form>
  );
}

function BlocoProcesso({ i, legais, multipla }: { i: number; legais: string[]; multipla: boolean }) {
  const [outro, setOutro] = useState(false);
  return (
    <fieldset className="oab-proc">
      <legend>
        <span className="oab-n">{i + 1}</span> Processo {i === 0 ? "prioritário" : `${i + 1} (opcional)`}
      </legend>

      <label className="campo">
        <span className="rot">Número do processo</span>
        <input name={`p${i}_numero`} className="ent proc-ent" inputMode="numeric" autoComplete="off" placeholder="0000000-00.0000.8.13.0000" />
      </label>

      <label className="campo">
        <span className="rot">Justificativa e providência necessária</span>
        <textarea name={`p${i}_just`} className="ent" rows={3} placeholder="Por que este processo é prioritário e o que precisa acontecer agora." />
      </label>

      <fieldset className="campo">
        <legend>Quem precisa agir</legend>
        <div className="resp-ops">
          <label className="resp-op">
            <input type="radio" name={`p${i}_resp`} value="Gabinete" />
            <span><b>Gabinete</b>Despacho, decisão ou sentença do juiz</span>
          </label>
          <label className="resp-op">
            <input type="radio" name={`p${i}_resp`} value="Secretaria" />
            <span><b>Secretaria</b>Cumprimento, expedição, certidão, intimação ou remessa</span>
          </label>
        </div>
      </fieldset>

      <fieldset className="campo">
        <legend>Nível de urgência</legend>
        <div className="niveis">
          {NIVEIS.map((n) => (
            <label key={n.v} className={`nivel-op n${n.v}`}>
              <input type="radio" name={`p${i}_urg`} value={n.v} />
              <span><b>{n.v}</b>{n.r}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="campo">
        <legend>Prioridade legal <span className="opc">se houver</span></legend>
        <div className="pilulas">
          {legais.map((l) => (
            <label key={l} className="pilula">
              <input
                type={multipla ? "checkbox" : "radio"}
                name={`p${i}_legal`}
                value={l}
                onChange={(e) => {
                  if (l === "Outro") setOutro(e.target.checked);
                  else if (!multipla) setOutro(false);
                }}
              />
              <span>{l}</span>
            </label>
          ))}
        </div>
        {outro && <input name={`p${i}_outro`} className="ent" placeholder="Qual prioridade?" autoFocus />}
      </fieldset>
    </fieldset>
  );
}
