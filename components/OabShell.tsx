import Link from "next/link";
import { demoMode } from "@/lib/config";
import { sairOAB } from "@/app/acoes";
import { Marca } from "@/components/Marca";
import { getUnidade } from "@/lib/unidade";
import { IconeSeta } from "@/components/icones";

/** Moldura das páginas da advocacia: topo, faixa verde, conteúdo e rodapé. */
export async function OabShell({
  email,
  titulo,
  frase,
  lateral,
  voltar,
  children,
}: {
  email: string | null;
  titulo: string;
  frase: string;
  lateral?: React.ReactNode;
  voltar?: boolean;
  children: React.ReactNode;
}) {
  const u = await getUnidade();
  return (
    <div className="oab">
      <header className="topo">
        <div className="topo-in">
          <Marca />
          <Link href="/entrar" className="oab-inicio">
            <IconeSeta size={16} />
            <span className="so-desktop">Página inicial</span>
            <span className="so-celular">Início</span>
          </Link>
          {email && !demoMode && (
            <form action={sairOAB} className="oab-conta">
              <span className="muted">{email}</span>
              <button type="submit" className="btn-texto">Sair</button>
            </form>
          )}
        </div>
      </header>

      <div className="faixa-hero">
        <div className="hero oab-hero">
          <div className="hero-txt">
            {voltar ? (
              <Link href="/oab" className="saudacao oab-voltar">Área da advocacia</Link>
            ) : (
              <p className="saudacao">Advocacia · {u.comarca ? `Comarca de ${u.comarca}/${u.uf}` : u.nome}</p>
            )}
            <h1 className="titulo-md">{titulo}</h1>
            <p className="frase">{frase}</p>
          </div>
          {lateral}
        </div>
      </div>

      <main className="pagina estreita oab-main">{children}</main>

      <footer className="rodape-simples">
        <div>
          <span>{u.nome} · {u.tribunal}</span>
          <span><a href="/privacidade">Privacidade</a></span>
        </div>
      </footer>
    </div>
  );
}

/** E-mail e nome de quem está logado (qualquer conta Google). */
export async function sessaoOAB(): Promise<{ email: string | null; nome: string }> {
  const { authConfigured } = await import("@/lib/config");
  if (demoMode) return { email: "demo@local", nome: "" };
  if (!authConfigured) return { email: null, nome: "" };
  const { auth } = await import("@/auth");
  const s = await auth();
  return { email: s?.user?.email || null, nome: s?.user?.name || "" };
}
