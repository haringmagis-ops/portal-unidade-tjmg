"use client";
import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { enviarPedido, type Estado } from "./acao";
import { IconeCaneta, IconeCheck, IconeSeta } from "@/components/icones";

export type OpcaoUrgencia = { valor: string; rotulo: string; cor: string; quando: string; prazo: string };

type Props = {
  nomeInicial: string;
  sistemas: string[];
  sistemaOutro: boolean;
  atos: string[];
  atoOutro: boolean;
  urgencias: OpcaoUrgencia[];
};

export function FormPedido(p: Props) {
  const [estado, acao, enviando] = useActionState<Estado, FormData>(enviarPedido, {});

  if (estado.ok && estado.resumo) {
    const r = estado.resumo;
    const u = p.urgencias.find((x) => x.valor === r.urgencia);
    return (
      <section className="pedido-ok" aria-live="polite">
        <span className="pedido-ok-ic"><IconeCheck size={26} /></span>
        <h2>{r.conferencia ? "Pedido enviado para conferência" : "Pedido enviado"}</h2>
        <p>
          {r.ato} no {r.sistema}, processo <span className="proc-inline">{r.processo}</span>.
          {r.conferencia ? (
            <> A Chefe de Secretaria confere antes. Conferido, o pedido entra sozinho na fila do juiz. Você recebe um e-mail quando ele for conferido ou devolvido.</>
          ) : (
            u && <> Urgência: <b>{u.rotulo}</b>. {u.prazo}</>
          )}
        </p>
        <div className="pedido-ok-acoes">
          <Link href="/assinaturas" className="btn btn-principal">
            Ver a fila <IconeSeta size={15} />
          </Link>
          <a href="/assinaturas/pedir" className="btn btn-linha">
            Fazer outro pedido
          </a>
        </div>
      </section>
    );
  }

  const c = estado.campos || {};
  return (
    <FormCorpo p={p} c={c} acao={acao} enviando={enviando} erro={estado.erro} />
  );
}

function FormCorpo({ p, c, acao, enviando, erro }: { p: Props; c: Record<string, string>; acao: (f: FormData) => void; enviando: boolean; erro?: string }) {
  const [destino, setDestino] = useState(c.destino || "juiz");
  const conf = destino === "conferencia";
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
      <fieldset className="campo">
        <legend>Encaminhar para</legend>
        <div className="destino-lista">
          <label className={`destino${!conf ? " on" : ""}`}>
            <input type="radio" name="destino" value="juiz" checked={!conf} onChange={() => setDestino("juiz")} />
            <span>
              <b>Assinatura do juiz</b>
              <span>O documento já está conferido. Vai direto para a fila de assinaturas.</span>
            </span>
          </label>
          <label className={`destino${conf ? " on" : ""}`}>
            <input type="radio" name="destino" value="conferencia" checked={conf} onChange={() => setDestino("conferencia")} />
            <span>
              <b>Conferência da Chefe de Secretaria</b>
              <span>A chefia confere antes. Conferido, o pedido entra sozinho na fila do juiz.</span>
            </span>
          </label>
        </div>
      </fieldset>

      <fieldset className="campo">
        <legend>Urgência</legend>
        <div className="urg-lista">
          {p.urgencias.map((u) => (
            <label key={u.valor} className={`urg u-${u.cor}`}>
              <input type="radio" name="urgencia" value={u.valor} defaultChecked={c.urgencia === u.valor} required />
              <span className="urg-corpo">
                <span className="urg-nome">{u.rotulo}</span>
                {u.quando && <span className="urg-quando">{u.quando}</span>}
                {u.prazo && <span className="urg-prazo">{u.prazo}</span>}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="campo-duplo">
        <Escolha nome="sistema" titulo="Sistema" opcoes={p.sistemas} outro={p.sistemaOutro} valor={c.sistema} valorOutro={c.sistemaOutro} />
        <label className="campo">
          <span className="rot">Número do processo</span>
          <input name="processo" className="ent proc-ent" inputMode="numeric" autoComplete="off" placeholder="0000000-00.0000.8.13.0000" defaultValue={c.processo} required />
          <span className="ajuda">Ou o número do SEI / expediente.</span>
        </label>
      </div>

      <Escolha nome="ato" titulo="Tipo de ato" opcoes={p.atos} outro={p.atoOutro} valor={c.ato} valorOutro={c.atoOutro} />

      <div className="campo-duplo">
        <label className="campo">
          <span className="rot">Seu nome</span>
          <input name="nome" className="ent" autoComplete="name" defaultValue={c.nome ?? p.nomeInicial} required />
        </label>
        <label className="campo">
          <span className="rot">Observação <span className="opc">opcional</span></span>
          <input name="obs" className="ent" placeholder="Ex.: audiência amanhã às 9h" defaultValue={c.obs} />
        </label>
      </div>

      {erro && (
        <div className="erro" role="alert">{erro}</div>
      )}

      <div className="pedido-enviar">
        <button type="submit" className={`btn ${conf ? "btn-principal" : "btn-urgente"}`} disabled={enviando}>
          <IconeCaneta size={17} />
          {enviando ? "Enviando…" : conf ? "Enviar para conferência" : "Enviar ao juiz"}
        </button>
        {conf && <span className="muted pedido-nota">A chefia recebe o pedido no painel e por e-mail.</span>}
      </div>
    </form>
  );
}

function Escolha({ nome, titulo, opcoes, outro, valor, valorOutro }: { nome: string; titulo: string; opcoes: string[]; outro: boolean; valor?: string; valorOutro?: string }) {
  const [sel, setSel] = useState(valor || "");
  return (
    <fieldset className="campo">
      <legend>{titulo}</legend>
      <div className="pilulas">
        {opcoes.map((o) => (
          <label key={o} className="pilula">
            <input type="radio" name={nome} value={o} checked={sel === o} onChange={() => setSel(o)} required />
            <span>{o}</span>
          </label>
        ))}
        {outro && (
          <label className="pilula">
            <input type="radio" name={nome} value="__outro__" checked={sel === "__outro__"} onChange={() => setSel("__outro__")} />
            <span>Outro</span>
          </label>
        )}
      </div>
      {sel === "__outro__" && (
        <input name={`${nome}Outro`} className="ent" placeholder={`Qual ${titulo.toLowerCase()}?`} defaultValue={valorOutro} autoFocus />
      )}
    </fieldset>
  );
}
