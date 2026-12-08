import Link from "next/link";
import { Topo } from "@/components/Topo";
import { Marca } from "@/components/Marca";
import { SISTEMAS } from "@/lib/conteudo";
import { requireUser } from "@/lib/user";
import { googleConfigured } from "@/lib/config";
import { paineisProdutividade, perfil } from "@/lib/papel";
import { getUnidade } from "@/lib/unidade";

export const dynamic = "force-dynamic";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const u = await getUnidade();
  const papeis = await perfil(user).catch(() => ({ nome: user.name, magistrado: false, chefia: false, admin: false }));
  const prod = await paineisProdutividade(user).catch(() => ({ gabinete: false, secretaria: false, oficiais: false }));
  return (
    <>
      <a href="#conteudo" className="skip">Pular para o conteúdo</a>
      <Topo user={user} nome={papeis.nome} magistrado={papeis.magistrado} chefia={papeis.chefia} admin={papeis.admin} produtividade={prod.gabinete || prod.secretaria || prod.oficiais} />
      {(user.demo || !googleConfigured) && (
        <div className="faixa-demo" role="note">
          <div>
            {user.demo ? "Modo demonstração: login ainda não configurado. " : ""}
            {!googleConfigured ? "Pauta, fila e mural mostram dados de exemplo até a conexão com o Google ser feita." : ""}
          </div>
        </div>
      )}
      <div id="conteudo">{children}</div>
      <footer className="rodape">
        <div className="rodape-in">
          <div className="rodape-marca">
            <Marca claro />
            <p>Portal interno dos servidores da {u.nome}.</p>
            <p className="rodape-aviso">Não publique peças processuais nem dados de partes neste portal.</p>
          </div>
          <nav aria-label="Atalhos do portal">
            <h2>Portal</h2>
            <Link href="/pauta">Pauta</Link>
            <Link href="/assinaturas">Assinaturas</Link>
            <Link href="/orientacoes">Orientações</Link>
            <Link href="/modelos">Modelos</Link>
            <Link href="/contatos">Contatos</Link>
          </nav>
          <nav aria-label="Sistemas processuais">
            <h2>Sistemas</h2>
            {SISTEMAS[0].links.map((l) => (
              <a key={l.url} href={l.url} target="_blank" rel="noreferrer">{l.nome}</a>
            ))}
          </nav>
          <nav aria-label="Institucional">
            <h2>Institucional</h2>
            <a href="https://www.tjmg.jus.br/" target="_blank" rel="noreferrer">Portal TJMG</a>
            <Link href="/privacidade">Privacidade</Link>
          </nav>
        </div>
      </footer>
    </>
  );
}
