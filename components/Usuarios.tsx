"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { removerUsuario, salvarUsuario, type EstadoUsuario } from "@/app/(portal)/usuarios/acao";
import type { Usuario } from "@/lib/usuarios";

export const CARGOS = ["Juiz", "Juiz visitante", "Assessor", "Chefe de Secretaria", "Chefe de Contadoria", "Servidor", "Estagiário", "Colaborador", "Outros"];

/** Lista de cargos; um cargo antigo fora da lista aparece também, para não se perder ao editar. */
function SelCargo({ atual = "" }: { atual?: string }) {
  const extra = atual && !CARGOS.includes(atual) ? [atual] : [];
  return (
    <select name="cargo" className="ent" required defaultValue={atual}>
      <option value="" disabled>Escolha…</option>
      {[...CARGOS, ...extra].map((c) => <option key={c} value={c}>{c}</option>)}
    </select>
  );
}

export function NovoUsuario() {
  const [estado, acao, enviando] = useActionState<EstadoUsuario, FormData>(salvarUsuario, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (estado.ok) ref.current?.reset(); }, [estado]);
  return (
    <form ref={ref} action={acao} className="usr-form">
      <input type="hidden" name="op" value="incluir" />
      <label className="campo">
        <span className="rot">Nome</span>
        <input name="nome" className="ent" required maxLength={150} autoComplete="off" />
      </label>
      <label className="campo">
        <span className="rot">E-mail (conta Google)</span>
        <input name="email" type="email" className="ent" required maxLength={120} autoComplete="off" />
      </label>
      <label className="campo">
        <span className="rot">Cargo</span>
        <SelCargo />
      </label>
      <button type="submit" className="btn btn-principal" disabled={enviando}>{enviando ? "Salvando…" : "Cadastrar"}</button>
      {estado.erro && <p className="erro" role="alert">{estado.erro}</p>}
      {estado.msg && <p className="ok" role="status">{estado.msg}</p>}
    </form>
  );
}

export function LinhaUsuario({ u, eu }: { u: Usuario; eu: boolean }) {
  const [editando, setEditando] = useState(false);
  const [salvo, salvar, salvando] = useActionState<EstadoUsuario, FormData>(salvarUsuario, {});
  const [rem, remover, removendo] = useActionState<EstadoUsuario, FormData>(removerUsuario, {});
  useEffect(() => { if (salvo.ok) setEditando(false); }, [salvo]);
  if (rem.ok) return null;
  return (
    <tr>
      {editando ? (
        <td colSpan={4}>
          <form action={salvar} className="usr-form usr-edita">
            <input type="hidden" name="op" value="editar" />
            <input type="hidden" name="email" value={u.email} />
            <label className="campo"><span className="rot">Nome</span><input name="nome" className="ent" defaultValue={u.nome} required /></label>
            <label className="campo"><span className="rot">E-mail</span><input className="ent" value={u.email} disabled /></label>
            <label className="campo"><span className="rot">Cargo</span><SelCargo atual={u.cargo} /></label>
            <button type="submit" className="btn btn-principal" disabled={salvando}>{salvando ? "Salvando…" : "Salvar"}</button>
            <button type="button" className="btn btn-linha" onClick={() => setEditando(false)}>Cancelar</button>
            {salvo.erro && <p className="erro" role="alert">{salvo.erro}</p>}
          </form>
        </td>
      ) : (
        <>
          <td><b>{u.nome || "—"}</b></td>
          <td className="usr-email">{u.email}</td>
          <td>{u.cargo || <span className="muted">—</span>}</td>
          <td className="usr-acoes">
            <button type="button" className="link-btn" onClick={() => setEditando(true)}>Editar</button>
            {!eu && (
              <form
                action={remover}
                onSubmit={(e) => { if (!confirm(`Remover o acesso de ${u.nome || u.email}?`)) e.preventDefault(); }}
              >
                <input type="hidden" name="email" value={u.email} />
                <button type="submit" className="link-btn usr-remover" disabled={removendo}>{removendo ? "Removendo…" : "Remover"}</button>
              </form>
            )}
            {rem.erro && <span className="erro">{rem.erro}</span>}
          </td>
        </>
      )}
    </tr>
  );
}
