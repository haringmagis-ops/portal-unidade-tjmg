import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { authConfigured, demoMode } from "@/lib/config";
import { entrar } from "@/app/acoes";
import { IconeGoogle, IconeFila, IconeCalendario, IconeSeta } from "@/components/icones";
import { Marca } from "@/components/Marca";
import { getUnidade } from "@/lib/unidade";

export const metadata: Metadata = { title: "Entrar" };
export const dynamic = "force-dynamic";

const ERROS: Record<string, string> = {
  AccessDenied: "Este e-mail ainda não tem acesso à área da equipe. Peça ao gabinete para incluí-lo na lista.",
  config: "O login do portal ainda não foi configurado. Avise o gabinete.",
};

export default async function Entrar({ searchParams }: { searchParams: Promise<{ error?: string; erro?: string }> }) {
  const u = await getUnidade();
  if (demoMode) redirect("/");
  const sp = await searchParams;
  const codigo = sp.erro || sp.error;
  const msg = codigo ? ERROS[codigo] || "Não foi possível entrar. Tente de novo." : null;

  return (
    <div className="login-wrap">
      <header className="topo">
        <div className="topo-in">
          <Marca />
        </div>
      </header>

      <div className="faixa-hero">
        <div className="hero entrada-hero">
          <div className="hero-txt">
            <p className="saudacao">{u.tribunal}</p>
            <h1 className="titulo-md">{u.comarca ? `Comarca de ${u.comarca}/${u.uf}` : u.nome}</h1>
            <p className="frase">Escolha a sua área para continuar.</p>
          </div>
        </div>
      </div>

      <main className="portas">
        <section className="porta" aria-labelledby="porta-equipe">
          <span className="porta-ic"><IconeFila size={22} /></span>
          <h2 id="porta-equipe">Portal dos Servidores</h2>
          <p>Pauta, pedidos de assinatura, orientações do juízo e avisos do gabinete.</p>
          {msg && <div className="erro" role="alert">{msg}</div>}
          {authConfigured ? (
            <form action={entrar}>
              <button className="btn btn-principal" type="submit">
                <IconeGoogle />
                Entrar com Google
              </button>
            </form>
          ) : (
            <button className="btn btn-principal" type="button" disabled style={{ opacity: 0.5 }}>Entrar com Google</button>
          )}
          <p className="nota">Acesso com a conta Google cadastrada pelo gabinete. Dúvidas de acesso: fale com o gabinete.</p>
        </section>

        <section className="porta" aria-labelledby="porta-oab">
          <span className="porta-ic"><IconeCalendario size={22} /></span>
          <h2 id="porta-oab">Advocacia</h2>
          <p>Indique processos prioritários do mês ou agende despacho com o Juízo por videoconferência.</p>
          <Link href="/oab" className="btn btn-principal">
            Entrar na área da advocacia
            <IconeSeta size={15} />
          </Link>
          <p className="nota">Com sua conta Google. Prioridades: do dia 1º ao dia 9 de cada mês.</p>
        </section>
      </main>

      <footer className="rodape-simples">
        <div>
          <span>{u.nome} · {u.tribunal}</span>
          <span><a href="/privacidade">Privacidade</a></span>
        </div>
      </footer>
    </div>
  );
}
