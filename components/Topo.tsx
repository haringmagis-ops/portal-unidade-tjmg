import Link from "next/link";
import { MenuCel, Nav } from "./Nav";
import { IconeLupa, IconeSair } from "./icones";
import { Marca } from "./Marca";
import { getUnidade } from "@/lib/unidade";
import type { User } from "@/lib/user";
import { sair } from "@/app/acoes";

export async function Topo({ user, nome, magistrado = false, chefia = false, admin = false, produtividade = false, raioX = false }: { user: User; nome?: string; magistrado?: boolean; chefia?: boolean; admin?: boolean; produtividade?: boolean; raioX?: boolean }) {
  const u = await getUnidade();
  const papel = [magistrado ? "Juiz de Direito" : chefia ? "Chefia de Secretaria" : "", admin ? "administrador" : ""].filter(Boolean).join(", ");
  return (
    <header className="topo">
      <div className="faixa-tj">
        <div>
          <span>{u.tribunal}{u.comarca ? `, Comarca de ${u.comarca}` : ""}</span>
          <span className="faixa-tj-dir">Área restrita a magistrados e servidores</span>
        </div>
      </div>
      <div className="topo-in">
        <Link href="/" className="marca-link" aria-label="Início">
          <Marca />
        </Link>
        <div className="topo-dir">
          <form action="/busca" role="search" className="busca">
            <IconeLupa size={15} />
            <input name="q" aria-label="Buscar no portal" placeholder="Buscar processo, aviso, pessoa ou página" />
          </form>
          <span className="quem-topo">
            <b>{nome || user.name}</b>
            {papel && <span>{papel.charAt(0).toUpperCase() + papel.slice(1)}</span>}
          </span>
          <details className="menu-user">
            <summary className="avatar" title={user.name} aria-label={`Conta de ${user.name}`}>
              {user.initials}
            </summary>
            <div>
              <div className="quem">{user.name}</div>
              <div className="mail">{user.email}</div>
              {user.demo ? (
                <span className="muted" style={{ fontSize: 13 }}>Login ainda não configurado</span>
              ) : (
                <form action={sair}>
                  <button className="link-btn" type="submit">
                    <IconeSair size={15} />
                    Sair
                  </button>
                </form>
              )}
            </div>
          </details>
          <MenuCel magistrado={magistrado} chefia={chefia} admin={admin} produtividade={produtividade} raioX={raioX} />
        </div>
      </div>
      <Nav magistrado={magistrado} chefia={chefia} admin={admin} produtividade={produtividade} raioX={raioX} />
    </header>
  );
}
