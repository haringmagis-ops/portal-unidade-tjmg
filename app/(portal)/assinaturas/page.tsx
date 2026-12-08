import { requireUser } from "@/lib/user";
import type { Metadata } from "next";
import Link from "next/link";
import { getFila } from "@/lib/dados";
import { seguro } from "@/lib/seguro";
import { IconeCaneta } from "@/components/icones";
import { Vazio } from "@/components/Vazio";
import { aguardando, listarConferencia } from "@/lib/conferencia";

export const metadata: Metadata = { title: "Assinaturas" };

export default async function Assinaturas() {
  await requireUser();
  const [fila, confs] = await Promise.all([seguro(getFila()), listarConferencia()]);
  const emConf = aguardando(confs).length;
  return (
    <main className="pagina">
      <div className="cabeca">
        <div>
          <h1 className="titulo-sm">Fila de assinaturas</h1>
          <p className="sub">Pedidos ainda não assinados, na ordem de prioridade. Quando o juiz assina, o pedido sai desta lista.</p>
        </div>
        <Link href="/assinaturas/pedir" className="btn btn-urgente">
          <IconeCaneta size={17} />
          Pedir assinatura
        </Link>
      </div>
      {emConf > 0 && (
        <p className="conf-faixa">
          <b>{emConf === 1 ? "1 pedido em conferência" : `${emConf} pedidos em conferência`}</b> com a Chefe de Secretaria. Entram nesta fila assim que forem conferidos.
        </p>
      )}
      {!fila && <Vazio tom="erro">Não foi possível ler a fila agora. Tente de novo em alguns minutos.</Vazio>}
      {fila?.pedidos.length === 0 && <Vazio tom="ok">Nenhum pedido pendente. Tudo assinado.</Vazio>}
      {fila && fila.pedidos.length > 0 && (
        <div className="tabela-rolar">
          <table className="tabela">
            <thead>
              <tr>
                <th scope="col">Urgência</th>
                <th scope="col">Ato</th>
                <th scope="col">Sistema</th>
                <th scope="col">Processo</th>
                <th scope="col">Pedido por</th>
                <th scope="col">Recebido em</th>
              </tr>
            </thead>
            <tbody>
              {fila.pedidos.map((p, i) => (
                <tr key={i}>
                  <td>
                    <span className="linha-ponto" style={{ alignItems: "baseline" }}>
                      <span className={`ponto ${p.cor}`} aria-hidden="true" style={{ marginTop: 0 }} />
                      {p.urgencia}
                    </span>
                  </td>
                  <td style={{ fontWeight: 600 }}>
                    {p.ato}
                    {(() => {
                      const m = p.obs.match(/^(Conferido por [^.]+)\.?\s*(.*)$/);
                      return (
                        <>
                          {m && <div><span className="etq-c verde">{m[1]}</span></div>}
                          {(m ? m[2] : p.obs) && <div className="muted" style={{ fontWeight: 400, fontSize: 13 }}>{m ? m[2] : p.obs}</div>}
                        </>
                      );
                    })()}
                  </td>
                  <td>{p.sistema}</td>
                  <td><span className="proc">{p.processo}</span></td>
                  <td>{p.servidor}</td>
                  <td className="tn muted">{p.recebido}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
