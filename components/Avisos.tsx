"use client";
import TextoAviso from "./TextoAviso";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { decidirAviso, salvarAviso, type EstadoAviso } from "@/app/(portal)/avisos/acao";

export const CATEGORIAS = ["Informativo", "Prazo", "Plantão", "Sistema fora do ar", "Outro"];

export type AvisoView = {
  id: string;
  data: string;
  titulo: string;
  texto: string;
  categoria: string;
  validade: string;
  por: string;
  situacao: "pendente" | "publicado" | "recusado" | "cumprido" | "retirado";
  decisao: string;
  alcance?: string;
};

const SIT: Record<string, string> = {
  pendente: "Aguardando validação",
  publicado: "Publicado",
  recusado: "Recusado",
  cumprido: "Cumprido",
  retirado: "Excluído",
};

const br = (ymd: string) => (ymd ? ymd.split("-").reverse().join("/") : "");

export function FormAviso({ inicial, publicaDireto, magistrado, aoSalvar }: { inicial?: AvisoView; publicaDireto: boolean; magistrado?: boolean; aoSalvar?: () => void }) {
  const [estado, acao, enviando] = useActionState<EstadoAviso, FormData>(salvarAviso, {});
  const form = useRef<HTMLFormElement>(null);
  const publicar = useRef("0");
  const ultimo = useRef(0);
  useEffect(() => {
    if (estado.ok && estado.vez && estado.vez !== ultimo.current) {
      ultimo.current = estado.vez;
      if (!inicial) form.current?.reset();
      aoSalvar?.();
    }
  }, [estado, inicial, aoSalvar]);
  const pendenteDoJuiz = magistrado && inicial?.situacao === "pendente";
  return (
    <form
      ref={form}
      className="aviso-form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        f.set("publicar", publicar.current);
        startTransition(() => acao(f));
      }}
    >
      {inicial && <input type="hidden" name="id" value={inicial.id} />}
      <label className="campo aviso-largo">
        <span className="rot">Título</span>
        <input name="titulo" className="ent" defaultValue={inicial?.titulo} maxLength={150} required />
      </label>
      <label className="campo">
        <span className="rot">Categoria</span>
        <select name="categoria" className="ent" defaultValue={inicial?.categoria || "Informativo"}>
          {CATEGORIAS.map((c) => <option key={c}>{c}</option>)}
        </select>
      </label>
      <label className="campo">
        <span className="rot">Sai do painel em <span className="opc">opcional</span></span>
        <input type="date" name="validade" className="ent" defaultValue={inicial?.validade} />
      </label>
      <label className="campo aviso-inteiro">
        <span className="rot">Texto <span className="opc">opcional</span></span>
        <textarea name="texto" className="ent" rows={6} defaultValue={inicial?.texto} maxLength={3000} />
      </label>
      <div className="aviso-inteiro comp-enviar">
        {pendenteDoJuiz ? (
          <>
            <button type="submit" className="btn btn-principal" disabled={enviando} onClick={() => (publicar.current = "1")}>Salvar e publicar</button>
            <button type="submit" className="btn btn-linha" disabled={enviando} onClick={() => (publicar.current = "0")}>Só salvar</button>
          </>
        ) : (
          <button type="submit" className="btn btn-principal" disabled={enviando}>
            {enviando ? "Enviando…" : inicial ? "Salvar alterações" : publicaDireto ? "Publicar aviso" : "Enviar para validação"}
          </button>
        )}
        {!inicial && (
          <span className="muted comp-dica">
            {publicaDireto ? "Seu aviso aparece no painel na hora." : "O aviso aparece no painel depois que o juiz validar."}
          </span>
        )}
      </div>
      <p className="comp-msg" aria-live="polite">
        {estado.erro ? <span className="erro">{estado.erro}</span> : estado.ok && !inicial ? (
          <span className="ok">{estado.publicado ? "Aviso publicado." : "Aviso enviado. Ele aparece no painel depois da validação do juiz."}</span>
        ) : null}
      </p>
    </form>
  );
}

/** Um aviso com as ações cabíveis: juiz (publicar, editar, recusar, cumprido, excluir) ou autor. */
export function AvisoItem({ a, magistrado, podeEditar, podeTirar, publicaDireto }: { a: AvisoView; magistrado: boolean; podeEditar: boolean; podeTirar: boolean; publicaDireto: boolean }) {
  const [estado, acao, enviando] = useActionState<EstadoAviso, FormData>(decidirAviso, {});
  const [editando, setEditando] = useState(false);
  const [recusando, setRecusando] = useState(false);
  const motivo = useRef<HTMLInputElement>(null);
  const fazer = (op: string) => {
    const f = new FormData();
    f.set("id", a.id);
    f.set("op", op);
    if (op === "recusar") f.set("motivo", motivo.current?.value || "");
    startTransition(() => acao(f));
  };
  const feito = estado.ok;
  return (
    <article className={`aviso-item s-${a.situacao} ${feito ? "feito" : ""}`}>
      <div className="comp-topo">
        {a.categoria && <span className="comp-tipo">{a.categoria}</span>}
        <span className={`comp-sit s-${a.situacao}`}>{SIT[a.situacao]}</span>
        {a.validade && <span className="muted tn" style={{ fontSize: 12.5 }}>sai do painel em {br(a.validade)}</span>}
      </div>
      <div className="comp-titulo">{a.titulo}</div>
      {a.texto && <TextoAviso texto={a.texto} />}
      {a.alcance && <p className="aviso-alcance">{a.alcance}</p>}
      <div className="comp-rodape muted">
        {a.por ? `Enviado por ${a.por}` : "Aviso do gabinete"}{a.data ? ` em ${br(a.data)}` : ""}
        {a.situacao === "recusado" && a.decisao ? ` · motivo: ${a.decisao}` : ""}
      </div>
      {!feito && (
        <div className="comp-acoes">
          {magistrado && a.situacao === "pendente" && (
            <button type="button" className="btn btn-principal btn-p" disabled={enviando} onClick={() => fazer("publicar")}>Publicar</button>
          )}
          {podeEditar && (
            <button type="button" className="btn-texto" onClick={() => setEditando((v) => !v)} aria-expanded={editando}>{editando ? "Fechar" : "Editar"}</button>
          )}
          {magistrado && a.situacao === "pendente" && (
            <button type="button" className="btn-texto perigo" onClick={() => setRecusando((v) => !v)}>Recusar</button>
          )}
          {podeTirar && a.situacao === "publicado" && (
            <>
              <button type="button" className="btn-texto" disabled={enviando} onClick={() => fazer("cumprido")}>Cumprido, tirar do painel</button>
              <button type="button" className="btn-texto perigo" disabled={enviando} onClick={() => fazer("retirar")}>Excluir</button>
            </>
          )}
          {magistrado && (a.situacao === "recusado" || a.situacao === "cumprido" || a.situacao === "retirado") && (
            <button type="button" className="btn-texto" disabled={enviando} onClick={() => fazer("publicar")}>Publicar de novo</button>
          )}
          <span aria-live="polite" className="comp-msg-in">
            {enviando ? "Salvando…" : estado.erro ? <span className="erro">{estado.erro}</span> : null}
          </span>
        </div>
      )}
      {feito && <p className="comp-msg"><span className="ok">Feito.</span></p>}
      {recusando && !feito && (
        <div className="aviso-recusa">
          <input ref={motivo} className="ent" placeholder="Motivo (opcional, aparece para quem enviou)" maxLength={300} />
          <button type="button" className="btn btn-linha" disabled={enviando} onClick={() => fazer("recusar")}>Confirmar recusa</button>
        </div>
      )}
      {editando && !feito && <FormAviso inicial={a} publicaDireto={publicaDireto} magistrado={magistrado} aoSalvar={() => setEditando(false)} />}
    </article>
  );
}
