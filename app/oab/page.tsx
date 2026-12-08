import type { Metadata } from "next";
import Link from "next/link";
import { authConfigured } from "@/lib/config";
import { advogadoCadastrado, janela } from "@/lib/oab";
import { entrarOAB } from "@/app/acoes";
import { IconeGoogle, IconeCalendario, IconeFila, IconeSeta } from "@/components/icones";
import { OabShell, sessaoOAB } from "@/components/OabShell";

export const metadata: Metadata = { title: "Área da advocacia" };
export const dynamic = "force-dynamic";

export default async function AreaOAB() {
  const { email } = await sessaoOAB();
  const j = janela();
  const cadastrado = await advogadoCadastrado(email);

  return (
    <OabShell
      email={email}
      titulo="Área da advocacia"
      frase={email ? (cadastrado ? "O que você precisa fazer?" : "Agende um despacho com o Juízo.") : "Entre com sua conta Google para agendar despacho com o Juízo ou, se for advogado cadastrado, indicar prioridades."}
    >
      {!email ? (
        <section className="cartao oab-entrar">
          <h2>Entrar</h2>
          <p>
            Use sua conta Google (Gmail ou e-mail profissional cadastrado no Google). O e-mail fica registrado nos seus
            pedidos e recebe as confirmações.
          </p>
          {authConfigured ? (
            <form action={entrarOAB}>
              <button className="btn btn-principal" type="submit">
                <IconeGoogle />
                Entrar com Google
              </button>
            </form>
          ) : (
            <p className="erro">O login ainda não foi configurado.</p>
          )}
        </section>
      ) : (
        <div className={`portas portas-oab${cadastrado ? "" : " portas-uma"}`}>
          {cadastrado && (
          <section className="porta">
            <span className="porta-ic"><IconeFila size={22} /></span>
            <h2>Indicar prioridades</h2>
            <p>Até três processos que precisam de movimentação prioritária neste mês.</p>
            <span className={`selo-prazo ${j.aberto ? "aberto" : "fechado"}`}>
              {j.aberto ? `Envio aberto até ${j.fechaEm}` : `Envio encerrado. Reabre em ${j.reabreEm}`}
            </span>
            <Link href="/oab/prioridades" className="btn btn-principal">
              Indicar prioridades
              <IconeSeta size={15} />
            </Link>
          </section>
          )}
          <section className="porta">
            <span className="porta-ic"><IconeCalendario size={22} /></span>
            <h2>Agendar despacho</h2>
            <p>Escolha um horário livre na agenda do Juízo. Despacho por videoconferência, com 10 minutos.</p>
            <span className="selo-prazo aberto">Segunda a sexta, das 13h às 17h</span>
            <Link href="/oab/despacho" className="btn btn-principal">
              Ver horários livres
              <IconeSeta size={15} />
            </Link>
          </section>
        </div>
      )}
    </OabShell>
  );
}
