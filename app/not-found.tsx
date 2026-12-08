import Link from "next/link";
export default function NaoEncontrado() {
  return (
    <main className="pagina estreita">
      <h1 className="titulo-sm">Página não encontrada</h1>
      <p className="sub">O endereço pode ter mudado. <Link href="/">Voltar ao início</Link>.</p>
    </main>
  );
}
