import { IconeAlerta, IconeCheck, IconeInfo } from "./icones";

type Tom = "ok" | "neutro" | "erro";

/** Estado vazio: ícone + frase curta + (opcional) uma ação. */
export function Vazio({ tom = "neutro", children, acao }: { tom?: Tom; children: React.ReactNode; acao?: React.ReactNode }) {
  const Icone = tom === "ok" ? IconeCheck : tom === "erro" ? IconeAlerta : IconeInfo;
  return (
    <div className={`vazio vazio-${tom}`} role={tom === "erro" ? "alert" : undefined}>
      <Icone size={18} />
      <span>
        {children}
        {acao && <span className="vazio-acao">{acao}</span>}
      </span>
    </div>
  );
}
