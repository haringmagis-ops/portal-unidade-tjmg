/** Título de seção com ícone, régua inferior e um complemento à direita. */
export function TituloSecao({
  id,
  icone,
  children,
  extra,
}: {
  id: string;
  icone: React.ReactNode;
  children: React.ReactNode;
  extra?: React.ReactNode;
}) {
  return (
    <div className="regua">
      <h2 id={id} className="sec sec-ic">
        {icone}
        {children}
      </h2>
      {extra}
    </div>
  );
}
