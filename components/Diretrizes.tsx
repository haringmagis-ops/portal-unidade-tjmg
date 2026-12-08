import type { Diretriz } from "@/lib/conteudo";
import { Atualizado } from "./Cartoes";

export function Diretrizes({ itens }: { itens: Diretriz[] }) {
  return (
    <div>
      {itens.map((d) => (
        <details className="diretriz" key={d.cod + d.titulo} id={d.cod ? d.cod.toLowerCase() : undefined}>
          <summary>
            <span className="cod">{d.cod || "—"}</span>
            <span>
              {d.titulo}
              <Atualizado em={d.atualizado} />
            </span>
          </summary>
          <div className="corpo">{d.texto}</div>
        </details>
      ))}
    </div>
  );
}
