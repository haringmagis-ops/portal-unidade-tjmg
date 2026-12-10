import type { Metadata } from "next";
import { requireUser } from "@/lib/user";
import { demoMode } from "@/lib/config";
import { DESPACHO_MINUTOS, diasSemPresencial, horariosExemplo, horariosLivres } from "@/lib/despachos";
import { Vazio } from "@/components/Vazio";
import { FormAgendarInterno } from "./Form";

export const metadata: Metadata = { title: "Agendar despacho para advogado" };
export const dynamic = "force-dynamic";

export default async function AgendarDespachoInterno() {
  await requireUser();
  const horarios = demoMode ? horariosExemplo() : await horariosLivres();
  const semPresencial = (await diasSemPresencial()).map((d) => d.data);
  return (
    <main className="pagina">
      <div>
        <h1 className="titulo-sm">Agendar despacho para um advogado</h1>
        <p className="sub">
          Para quando o advogado pede o despacho pelo balcão, telefone ou e-mail: a equipe escolhe um horário livre na
          agenda do Juízo e informa os dados dele. O advogado recebe a confirmação por e-mail — são {DESPACHO_MINUTOS} minutos
          por despacho, de segunda a sexta, das 13h às 17h. Vale a mesma regra da área da advocacia: um despacho marcado por advogado.
        </p>
      </div>
      {horarios === null ? (
        <Vazio tom="erro">Não foi possível consultar a agenda agora. Tente de novo em alguns minutos.</Vazio>
      ) : (
        <FormAgendarInterno horarios={horarios} semPresencial={semPresencial} />
      )}
    </main>
  );
}
