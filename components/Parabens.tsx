"use client";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { darParabens, decidirMensagem, marcar, mudarModo } from "@/app/(portal)/parabens/acao";

const FRASES = ["Feliz aniversário!", "Muita saúde e paz!", "Parabéns! Um dia muito feliz para você."];
const MAX = 280;

function IconeBolo({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M3 20h18M5 20v-7a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v7M5 15c1.5 1 3 1 4.5 0s3-1 4.5 0 3 1 5 0M12 12V8M12 5.5a1 1 0 0 0 0-2" />
    </svg>
  );
}

type Msg = { id: string; de: string; texto: string; quando: string };

/** Faixa que só quem faz aniversário vê, no dia. Fechar vale até o fim do dia (neste navegador). */
export function FaixaParabens({ nome, dia, mes, texto, mensagens, semTexto, chave }: { nome: string; dia: string; mes: string; texto: string; mensagens: Msg[]; semTexto: string[]; chave: string }) {
  const [fechada, setFechada] = useState(false);
  const [ver, setVer] = useState(false);
  useEffect(() => {
    try { if (localStorage.getItem(chave) === "1") setFechada(true); } catch { /* sem armazenamento */ }
  }, [chave]);
  if (fechada) return null;
  const total = mensagens.length + semTexto.length;
  const fechar = () => {
    setFechada(true);
    try { localStorage.setItem(chave, "1"); } catch { /* sem armazenamento */ }
  };
  return (
    <>
      <section className="parab-faixa" aria-label="Parabéns">
        <div className="parab-data">
          <IconeBolo />
          <span className="parab-dia">{dia}</span>
          <span className="parab-mes">{mes}</span>
        </div>
        <div className="parab-corpo">
          <h2>Feliz aniversário, {nome}</h2>
          <p>{texto}</p>
          <div className="parab-acoes">
            {total > 0 && (
              <button type="button" className="btn btn-principal" onClick={() => setVer(!ver)} aria-expanded={ver}>
                {ver ? "Ocultar mensagens" : "Ver mensagens"}
              </button>
            )}
            <button type="button" className="btn btn-linha" onClick={fechar}>Obrigado(a), fechar</button>
            <span className="muted">{total === 0 ? "As mensagens dos colegas aparecem aqui ao longo do dia." : `${total} ${total === 1 ? "colega deixou" : "colegas deixaram"} parabéns`}</span>
          </div>
        </div>
      </section>
      {ver && total > 0 && (
        <section className="painel parab-msgs" aria-label="Mensagens da equipe">
          <h3 className="c-h3">Mensagens da equipe</h3>
          <div className="parab-grade">
            {mensagens.map((m) => (
              <div key={m.id} className="parab-msg">
                <p>{m.texto}</p>
                <span className="muted">{m.de} · {m.quando}</span>
              </div>
            ))}
          </div>
          {semTexto.length > 0 && <p className="muted parab-nota">Também deram parabéns: {semTexto.join(", ")}.</p>}
        </section>
      )}
    </>
  );
}

/** Cartão que os colegas veem no Início. */
export function CartaoAniversario({ linha, nome, setor, iniciais, enviado, pendente, modoAprovar }: { linha: number; nome: string; setor: string; iniciais: string; enviado: boolean; pendente: boolean; modoAprovar: boolean }) {
  const [aberto, setAberto] = useState(false);
  const [texto, setTexto] = useState("");
  const [feito, setFeito] = useState(enviado);
  const [espera, setEspera] = useState(pendente);
  const [erro, setErro] = useState("");
  const [carregando, iniciar] = useTransition();
  const router = useRouter();
  const primeiro = nome.split(" ")[0];
  const enviar = () => {
    setErro("");
    iniciar(async () => {
      const r = await darParabens(linha, texto);
      if (!r.ok) { setErro(r.erro || "Não foi possível enviar."); return; }
      setFeito(true);
      setEspera(r.situacao === "pendente");
      setAberto(false);
      router.refresh();
    });
  };
  return (
    <section className="painel parab-cartao" aria-label={`Aniversário de ${nome}`}>
      <div className="parab-linha">
        <div className="parab-avatar" aria-hidden="true">{iniciais}</div>
        <div className="parab-quem">
          <span className="parab-rotulo">Hoje é aniversário</span>
          <b>{nome}</b>
          {setor && <span className="muted">{setor}</span>}
        </div>
        {feito ? (
          <span className="etq-c verde">{espera ? "Parabéns enviados · aguardando aprovação" : "Parabéns enviados"}</span>
        ) : !aberto ? (
          <button type="button" className="btn btn-principal" onClick={() => setAberto(true)}>Dar parabéns</button>
        ) : null}
        {feito && !aberto && (
          <button type="button" className="btn btn-linha" onClick={() => setAberto(true)}>Mudar mensagem</button>
        )}
      </div>
      {aberto && (
        <div className="parab-form">
          <p className="muted">Escolha uma frase ou escreva a sua. A mensagem é opcional.</p>
          <div className="parab-frases">
            {FRASES.map((f) => (
              <button key={f} type="button" className="btn btn-linha" onClick={() => setTexto(f)}>{f}</button>
            ))}
          </div>
          <label className="parab-campo">
            Sua mensagem para {primeiro}
            <textarea rows={3} maxLength={MAX} value={texto} onChange={(e) => setTexto(e.target.value)} />
            <span className="muted">{texto.length}/{MAX}</span>
          </label>
          <div className="parab-acoes">
            <button type="button" className="btn btn-principal" onClick={enviar} disabled={carregando}>{carregando ? "Enviando…" : "Enviar parabéns"}</button>
            <button type="button" className="btn btn-linha" onClick={() => setAberto(false)}>Cancelar</button>
            <span className="muted">Só {primeiro} e o juiz veem a mensagem{modoAprovar ? "; ela aparece depois da aprovação do juiz" : ""}.</span>
          </div>
          {erro && <p className="erro" role="alert">{erro}</p>}
        </div>
      )}
    </section>
  );
}

/* --------------------------- Administrador --------------------------- */

function useAcao() {
  const [erro, setErro] = useState("");
  const [carregando, iniciar] = useTransition();
  const router = useRouter();
  const rodar = (f: () => Promise<{ ok?: boolean; erro?: string }>) => {
    setErro("");
    iniciar(async () => {
      const r = await f();
      if (!r.ok) setErro(r.erro || "Não foi possível registrar.");
      else router.refresh();
    });
  };
  return { erro, carregando, rodar };
}

export function BotaoDecidir({ id, situacao }: { id: string; situacao: "visivel" | "pendente" | "vetada" }) {
  const { erro, carregando, rodar } = useAcao();
  return (
    <span className="parab-botoes">
      {situacao !== "visivel" && (
        <button type="button" className="btn btn-linha" disabled={carregando} onClick={() => rodar(() => decidirMensagem(id, "visivel"))}>
          {situacao === "pendente" ? "Aprovar" : "Restaurar"}
        </button>
      )}
      {situacao !== "vetada" && (
        <button type="button" className="btn btn-linha parab-vetar" disabled={carregando} onClick={() => rodar(() => decidirMensagem(id, "vetada"))}>Vetar</button>
      )}
      {erro && <span className="erro" role="alert">{erro}</span>}
    </span>
  );
}

export function BotaoMarcar({ op, linha, nome, valor, rotulo, linhaFina }: { op: "confirmar" | "aprovarTexto"; linha: number; nome: string; valor: boolean; rotulo: string; linhaFina?: boolean }) {
  const { erro, carregando, rodar } = useAcao();
  return (
    <span className="parab-botoes">
      <button type="button" className={`btn ${valor ? "btn-principal" : "btn-linha"}${linhaFina ? " btn-fino" : ""}`} disabled={carregando} onClick={() => rodar(() => marcar(op, linha, nome, valor))}>
        {carregando ? "…" : rotulo}
      </button>
      {erro && <span className="erro" role="alert">{erro}</span>}
    </span>
  );
}

export function SeletorModo({ modo }: { modo: "na hora" | "aprovar" }) {
  const { erro, carregando, rodar } = useAcao();
  const [m, setM] = useState(modo);
  const escolher = (v: "na hora" | "aprovar") => {
    setM(v);
    rodar(() => mudarModo(v));
  };
  return (
    <fieldset className="parab-modo" disabled={carregando}>
      <legend className="sr-only">Moderação das mensagens</legend>
      <label><input type="radio" name="modo" checked={m === "na hora"} onChange={() => escolher("na hora")} /> Aparecem na hora; eu posso vetar depois</label>
      <label><input type="radio" name="modo" checked={m === "aprovar"} onChange={() => escolher("aprovar")} /> Só aparecem depois que eu aprovar</label>
      {erro && <span className="erro" role="alert">{erro}</span>}
    </fieldset>
  );
}
