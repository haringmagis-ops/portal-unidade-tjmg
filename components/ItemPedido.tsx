import type { Pedido } from "@/lib/dados";

export function ItemPedido({ p }: { p: Pedido }) {
  return (
    <div className="item linha-ponto">
      <span className={`ponto ${p.cor}`} aria-hidden="true" />
      <div style={{ minWidth: 0 }}>
        <div className="item-t">{p.ato || "Pedido"}</div>
        <div className="item-m">{[p.urgencia, p.sistema].filter(Boolean).join(", ")}</div>
        {p.processo && <div className="proc">{p.processo}</div>}
      </div>
    </div>
  );
}
