"use client";
import { useActionState, useState } from "react";
import { conferirPedido, devolverPedido, type EstadoConf } from "@/app/(portal)/chefia/conferencia";

export type ItemConf = { id: string; recebido: string; urgencia: string; urgente: boolean; ato: string; sistema: string; processo: string; nome: string; obs: string };

export function ListaConferencia({ itens }: { itens: ItemConf[] }) {
  return (
    <section aria-labelledby="conf" className="painel conf-painel">
      <div className="painel-topo">
        <h2 id="conf">
          Conferência antes da assinatura{" "}
          {itens.length > 0 && <span className="etq-c ambar conf-n">{itens.length} aguardando</span>}
        </h2>
        <span className="muted c-nota">Conferido, o pedido entra sozinho na fila do juiz</span>
      </div>
      {itens.length === 0 && <p className="painel-corpo muted" style={{ margin: 0 }}>Nenhum documento aguardando conferência.</p>}
      {itens.map((i) => <LinhaConf key={i.id} i={i} />)}
    </section>
  );
}

function LinhaConf({ i }: { i: ItemConf }) {
  const [conf, conferir, conferindo] = useActionState<EstadoConf, FormData>(conferirPedido, {});
  const [dev, devolver, devolvendo] = useActionState<EstadoConf, FormData>(devolverPedido, {});
  const [abrir, setAbrir] = useState(false);
  if (conf.ok || dev.ok) return <p className="conf-feito">{i.ato}, processo {i.processo}: {conf.msg || dev.msg}</p>;
  return (
    <div className="conf-item">
      <div className="conf-quando">
        <span className={`etq-c ${i.urgente ? "vermelho" : /prazo/i.test(i.urgencia) ? "ambar" : "cinza"}`}>{i.urgencia || "Normal"}</span>
        <span className="tn">{i.recebido}</span>
      </div>
      <div className="conf-txt">
        <p className="conf-t">{i.ato} <span className="muted">no {i.sistema}</span></p>
        <p className="tn conf-proc">{i.processo}</p>
        <p className="muted conf-m">Pedido por <b>{i.nome}</b>.{i.obs ? ` ${i.obs}` : ""}</p>
        {abrir && (
          <form action={devolver} className="conf-dev">
            <input type="hidden" name="id" value={i.id} />
            <input name="motivo" className="ent" placeholder="O que precisa corrigir?" required maxLength={500} autoFocus />
            <button type="submit" className="btn btn-linha conf-dev-btn" disabled={devolvendo}>{devolvendo ? "Devolvendo…" : "Devolver com este motivo"}</button>
          </form>
        )}
        {(conf.erro || dev.erro) && <p className="erro" role="alert">{conf.erro || dev.erro}</p>}
      </div>
      <div className="conf-acoes">
        <form action={conferir}>
          <input type="hidden" name="id" value={i.id} />
          <button type="submit" className="btn btn-principal" disabled={conferindo}>{conferindo ? "Enviando…" : "Conferido, enviar ao juiz"}</button>
        </form>
        <button type="button" className="btn btn-linha" onClick={() => setAbrir(!abrir)}>Devolver ao servidor</button>
      </div>
    </div>
  );
}
