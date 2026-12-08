import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { advogadoCadastrado, janela, lerFormularioOAB } from "@/lib/oab";
import { IconeCalendario, IconeAlerta } from "@/components/icones";
import { OabShell, sessaoOAB } from "@/components/OabShell";
import { FormOAB } from "../FormOAB";

export const metadata: Metadata = { title: "Prioridades do mês" };
export const dynamic = "force-dynamic";

const LEGAIS_PADRAO = ["Infância e Adolescência", "Idoso", "Doenças Graves", "Violência Doméstica", "Outro"];

export default async function PrioridadesOAB() {
  const { email, nome } = await sessaoOAB();
  if (!email || !(await advogadoCadastrado(email))) redirect("/oab");
  const j = janela();
  const est = j.aberto ? await lerFormularioOAB() : null;
  const legais = est?.processos[0].legal?.opcoes.length ? est.processos[0].legal.opcoes : LEGAIS_PADRAO;
  const multipla = est?.processos[0].legal ? est.processos[0].legal.tipo === 4 : true;

  return (
    <OabShell
      email={email}
      voltar
      titulo="Prioridades do mês"
      frase="Indique até três processos que precisam de movimentação prioritária. A lista chega direto ao gabinete."
      lateral={
        <div className={`oab-prazo ${j.aberto ? "aberto" : "fechado"}`}>
          <IconeCalendario size={22} />
          {j.aberto ? (
            <span>
              <b>Envio aberto até {j.fechaEm}</b>
              {j.diasRestantes === 0 ? "Hoje é o último dia." : `Faltam ${j.diasRestantes} dia${j.diasRestantes === 1 ? "" : "s"}.`}
            </span>
          ) : (
            <span>
              <b>Envio encerrado</b>
              Reabre em {j.reabreEm}.
            </span>
          )}
        </div>
      }
    >
      {!j.aberto ? (
        <section className="cartao oab-fechado">
          <IconeAlerta size={26} />
          <h2>O prazo de {j.mesNome} terminou</h2>
          <p>
            Os pedidos são recebidos do dia 1º ao dia 9 de cada mês. O próximo envio abre em <b>{j.reabreEm}</b>.
          </p>
        </section>
      ) : (
        <FormOAB nomeInicial={nome} email={email} legais={legais} multipla={multipla} fechaEm={j.fechaEm} />
      )}

      <section className="oab-regras">
        <h2>Como funciona</h2>
        <ul>
          <li>Até três processos por envio, em ordem de prioridade.</li>
          <li>Envios do dia 1º ao dia 9 de cada mês. A partir do dia 10 o formulário fica fechado até o mês seguinte.</li>
          <li>Para cada processo, explique o motivo da prioridade e o que precisa acontecer agora. A justificativa é obrigatória.</li>
          <li>Marque as prioridades legais que se aplicam (infância, idoso, doença grave, violência doméstica).</li>
        </ul>
      </section>
    </OabShell>
  );
}
