import { getNoticias } from "@/lib/noticias";
import { quando } from "@/lib/datas";
import { Vazio } from "./Vazio";
import { IconeExterno } from "./icones";

export async function Noticias() {
  const tribunais = await getNoticias();
  const agora = new Date();
  return (
    <div className="tres">
      {tribunais.map((t) => (
        <div key={t.id}>
          <div className="trib">
            <span>{t.nome}</span>
            <a href={t.site} target="_blank" rel="noopener noreferrer" className="trib-site">
              Ver todas <IconeExterno size={13} />
            </a>
          </div>
          {t.itens.length === 0 && (
            <Vazio>
              Sem notícias novas do {t.nome} agora.
            </Vazio>
          )}
          {t.itens.map((n) => (
            <a key={n.link} href={n.link} className="noticia" target="_blank" rel="noopener noreferrer">
              <span className="noticia-meta">
                <span className="noticia-fonte">{n.fonte}</span>
                {n.data && (
                  <time className="tn" dateTime={n.data.toISOString()}>
                    {quando(n.data, agora)}
                  </time>
                )}
              </span>
              <span className="noticia-t">{n.titulo}</span>
            </a>
          ))}
        </div>
      ))}
    </div>
  );
}

export function NoticiasCarregando() {
  return (
    <div className="tres" aria-busy="true">
      {["TJMG", "STJ", "STF"].map((n) => (
        <div key={n}>
          <div className="trib"><span>{n}</span></div>
          <div className="esqueleto" />
          <div className="esqueleto" />
          <div className="esqueleto curto" />
        </div>
      ))}
    </div>
  );
}
