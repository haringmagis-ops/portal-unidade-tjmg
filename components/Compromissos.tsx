"use client";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { mudarSituacao, salvarCompromisso, type EstadoComp } from "@/app/(portal)/compromissos/acao";

export const TIPOS: Record<string, string> = {
  turma: "Sessão da Turma Recursal",
  despacho: "Despacho por telefone",
  visita: "Visita",
  externo: "Compromisso externo",
  reuniao: "Reunião",
  outro: "Outro",
};

export type CompView = {
  id: string;
  tipo: string;
  titulo: string;
  data: string;
  inicio: string;
  fim: string;
  local: string;
  providencia: string;
  processo: string;
  por: string;
  em: string;
  situacao: "aberto" | "concluido" | "cancelado";
  naAgenda: boolean;
  alteradoPor: string;
  alteradoEm: string;
};

const DIAS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
export function dataCurta(ymd: string) {
  const [y, m, d] = ymd.split("-").map(Number);
  const wd = new Date(Date.UTC(y, m - 1, d, 12)).getUTCDay();
  return `${DIAS[wd]}, ${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}`;
}

export function FormCompromisso({ inicial, aoSalvar, rotulo = "Registrar compromisso" }: { inicial?: Partial<CompView>; aoSalvar?: () => void; rotulo?: string }) {
  const [estado, acao, enviando] = useActionState<EstadoComp, FormData>(salvarCompromisso, {});
  const form = useRef<HTMLFormElement>(null);
  const [tipo, setTipo] = useState(inicial?.tipo || "");
  const ultimo = useRef(0);
  useEffect(() => {
    if (estado.ok && estado.vez && estado.vez !== ultimo.current) {
      ultimo.current = estado.vez;
      if (!inicial?.id) { form.current?.reset(); setTipo(""); }
      aoSalvar?.();
    }
  }, [estado, inicial?.id, aoSalvar]);
  const i = inicial || {};
  return (
    <form
      ref={form}
      className="comp-form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        startTransition(() => acao(f));
      }}
    >
      {i.id && <input type="hidden" name="id" value={i.id} />}
      <label className="campo">
        <span className="rot">Tipo</span>
        <select name="tipo" className="ent" value={tipo} onChange={(e) => setTipo(e.target.value)} required>
          <option value="" disabled>Escolha</option>
          {Object.entries(TIPOS).map(([v, r]) => <option key={v} value={v}>{r}</option>)}
        </select>
      </label>
      <label className="campo comp-largo">
        <span className="rot">{tipo === "despacho" ? "Quem vai despachar (nome, OAB, assunto)" : "O que é"}</span>
        <input name="titulo" className="ent" defaultValue={i.titulo} required maxLength={200}
          placeholder={tipo === "despacho" ? "Dr. Fulano (OAB 12.345) – pedido de liminar" : "Ex.: sessão ordinária, visita da Corregedoria"} />
      </label>
      <label className="campo">
        <span className="rot">Data</span>
        <input type="date" name="data" className="ent" defaultValue={i.data} required />
      </label>
      <label className="campo">
        <span className="rot">Início <span className="opc">se tiver horário</span></span>
        <input type="time" name="inicio" className="ent" defaultValue={i.inicio} step={300} />
      </label>
      <label className="campo">
        <span className="rot">Término <span className="opc">opcional</span></span>
        <input type="time" name="fim" className="ent" defaultValue={i.fim} step={300} />
      </label>
      <label className="campo comp-largo">
        <span className="rot">{tipo === "despacho" ? "Telefone" : "Local ou link"} <span className="opc">opcional</span></span>
        <input name="local" className="ent" defaultValue={i.local} maxLength={300} />
      </label>
      <label className="campo">
        <span className="rot">Processo <span className="opc">opcional</span></span>
        <input name="processo" className="ent proc-ent" inputMode="numeric" defaultValue={i.processo} maxLength={40} placeholder="0000000-00.0000.8.13.0000" />
      </label>
      <label className="campo comp-inteiro">
        <span className="rot">Providência para o juiz lembrar <span className="opc">opcional</span></span>
        <textarea name="providencia" className="ent" rows={2} defaultValue={i.providencia} maxLength={1000}
          placeholder="Ex.: separar os autos, confirmar o link, levar o relatório" />
      </label>
      <div className="comp-inteiro comp-enviar">
        <button type="submit" className="btn btn-principal" disabled={enviando}>{enviando ? "Salvando…" : rotulo}</button>
        <span className="muted comp-dica">Com horário, o compromisso entra na agenda do juiz e na Pauta. Sem horário, aparece só como lembrete do dia.</span>
      </div>
      <p className="comp-msg" aria-live="polite">
        {estado.erro ? <span className="erro">{estado.erro}</span> : estado.ok && !i.id ? <span className="ok">Compromisso registrado.</span> : null}
      </p>
    </form>
  );
}

export function CompromissoItem({ c, podeEditar, hoje }: { c: CompView; podeEditar: boolean; hoje: string }) {
  const [estado, acao, enviando] = useActionState<EstadoComp, FormData>(mudarSituacao, {});
  const [editando, setEditando] = useState(false);
  const mudar = (situacao: string) => {
    const f = new FormData();
    f.set("id", c.id);
    f.set("situacao", situacao);
    startTransition(() => acao(f));
  };
  const atrasado = c.situacao === "aberto" && c.data < hoje;
  return (
    <article className={`comp s-${c.situacao} ${atrasado ? "atrasado" : ""}`}>
      <div className="comp-quando tn">
        <b>{dataCurta(c.data)}</b>
        <span>{c.inicio ? `${c.inicio}${c.fim ? `–${c.fim}` : ""}` : "sem horário"}</span>
      </div>
      <div className="comp-corpo">
        <div className="comp-topo">
          <span className={`comp-tipo t-${c.tipo}`}>{TIPOS[c.tipo] || c.tipo}</span>
          {c.situacao !== "aberto" && <span className={`comp-sit s-${c.situacao}`}>{c.situacao === "concluido" ? "Cumprido" : "Cancelado"}</span>}
          {atrasado && <span className="comp-sit s-atrasado">Data passou</span>}
          {c.naAgenda && c.situacao === "aberto" && <span className="comp-agenda">Na agenda</span>}
        </div>
        <div className="comp-titulo">{c.titulo}</div>
        {(c.local || c.processo) && (
          <div className="item-m">
            {c.local}
            {c.local && c.processo ? " · " : ""}
            {c.processo && <span className="proc-inline">{c.processo}</span>}
          </div>
        )}
        {c.providencia && <p className="comp-prov"><b>Providência:</b> {c.providencia}</p>}
        <div className="comp-rodape muted">
          Registrado por {c.por || "—"}{c.em ? ` em ${c.em}` : ""}
          {c.alteradoPor ? ` · alterado por ${c.alteradoPor} em ${c.alteradoEm}` : ""}
        </div>
        <div className="comp-acoes">
          {c.situacao === "aberto" && (
            <button type="button" className="btn-texto" disabled={enviando} onClick={() => mudar("concluido")}>Cumprido</button>
          )}
          {podeEditar && c.situacao === "aberto" && (
            <button type="button" className="btn-texto" onClick={() => setEditando((v) => !v)} aria-expanded={editando}>{editando ? "Fechar" : "Editar"}</button>
          )}
          {podeEditar && c.situacao === "aberto" && (
            <button type="button" className="btn-texto perigo" disabled={enviando} onClick={() => mudar("cancelado")}>Cancelar</button>
          )}
          {podeEditar && c.situacao !== "aberto" && (
            <button type="button" className="btn-texto" disabled={enviando} onClick={() => mudar("aberto")}>Reabrir</button>
          )}
          <span aria-live="polite" className="comp-msg-in">
            {enviando ? "Salvando…" : estado.erro ? <span className="erro">{estado.erro}</span> : null}
          </span>
        </div>
        {editando && <FormCompromisso inicial={c} rotulo="Salvar alterações" aoSalvar={() => setEditando(false)} />}
      </div>
    </article>
  );
}
