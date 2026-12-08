import type { Metadata } from "next";
import { requireUser } from "@/lib/user";
import { perfil } from "@/lib/papel";
import { nomesEquipe } from "@/lib/tarefas";
import { getProvidencias } from "@/lib/providencias";
import { ymd } from "@/lib/datas";
import { seguro } from "@/lib/seguro";
import { Vazio } from "@/components/Vazio";
import { ProvidenciasPedidas, ProvidenciasRecebidas } from "@/components/PainelProvidencias";

export const metadata: Metadata = { title: "Providências" };

export default async function Providencias({ searchParams }: { searchParams: Promise<{ para?: string }> }) {
  const u = await requireUser();
  const [eu, lista, equipe, sp] = await Promise.all([perfil(u), seguro(getProvidencias()), nomesEquipe(), searchParams]);
  const hoje = ymd();
  const erro = !lista && <Vazio tom="erro">Não foi possível ler as providências agora. Tente de novo em alguns minutos.</Vazio>;

  if (eu.magistrado || eu.chefia) {
    const filtro = sp.para && equipe.includes(sp.para) ? sp.para : "";
    return (
      <main className="pagina">
        <div>
          <h1 className="titulo-sm">Providências</h1>
          <p className="sub">
            Peça uma providência a um colaborador. Ele recebe um e-mail, vê o pedido na página inicial e marca quando cumprir.
            Você confere e finaliza, ou reabre para ajuste. Tudo fica no histórico.
          </p>
        </div>
        {erro}
        <ProvidenciasPedidas eu={eu} lista={lista || []} equipe={equipe} hoje={hoje} filtro={filtro} rota="/providencias" />
        {eu.chefia && (lista || []).some((p) => p.para === eu.nome) && (
          <ProvidenciasRecebidas eu={eu} lista={lista || []} hoje={hoje} titulo="Pedidas a você" />
        )}
      </main>
    );
  }

  return (
    <main className="pagina">
      <div>
        <h1 className="titulo-sm">Providências</h1>
        <p className="sub">
          O que o juiz ou a chefia pediram a você. Marque &quot;Em andamento&quot; quando começar e &quot;Cumprida&quot; quando terminar.
          Quem pediu confere e finaliza, ou reabre para ajuste. Tudo fica no histórico.
        </p>
      </div>
      {erro}
      <ProvidenciasRecebidas eu={eu} lista={lista || []} hoje={hoje} />
    </main>
  );
}
