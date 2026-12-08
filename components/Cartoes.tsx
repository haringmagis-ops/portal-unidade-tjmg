import { IconeSeta } from "./icones";
import { ymd, addDays, ddmm } from "@/lib/datas";

/** Etiqueta "Atualizado em dd/mm", exibida por 30 dias após a mudança. */
export function Atualizado({ em }: { em?: string }) {
  if (!em || em < addDays(ymd(), -30)) return null;
  return <span className="tag-atual">Atualizado em {ddmm(em)}</span>;
}

export function recente(em?: string) {
  return Boolean(em && em >= addDays(ymd(), -30));
}

type Cartao = { chave: string; sigla: string; nome: string; desc: string; url?: string; destaque?: boolean; atualizado?: string; pendente?: string };

/** Grade de cartões tipográficos: sigla grande em cima, nome e descrição embaixo, seta no canto. */
export function Cartoes({ itens }: { itens: Cartao[] }) {
  return (
    <div className="cartoes">
      {itens.map((c) => {
        const corpo = (
          <>
            <span className="cartao-sigla">{c.sigla}</span>
            <span className="cartao-rodape">
              <span>
                <span className="cartao-nome">{c.nome}</span>
                <span className="cartao-desc">{c.desc}</span>
                {c.pendente && <span className="cartao-desc pendente">{c.pendente}</span>}
              </span>
              {c.url && <IconeSeta size={18} />}
            </span>
            <Atualizado em={c.atualizado} />
          </>
        );
        const cls = `cartao-t ${c.destaque ? "inv" : ""} ${c.url ? "" : "off"}`;
        return c.url ? (
          <a key={c.chave} href={c.url} className={cls} target="_blank" rel="noopener noreferrer">
            {corpo}
          </a>
        ) : (
          <div key={c.chave} className={cls}>
            {corpo}
          </div>
        );
      })}
    </div>
  );
}
