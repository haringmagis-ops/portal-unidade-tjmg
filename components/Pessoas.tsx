"use client";
import { useActionState, useEffect, useRef } from "react";
import { removerAdvogado, removerPessoa, salvarAdvogado, salvarPessoa, type Estado } from "@/app/(portal)/pessoas/acao";

const PERFIS = ["Juiz", "Juiz visitante", "Assessor", "Chefe de Secretaria", "Chefe de Contadoria", "Servidor", "Estagiário", "Colaborador", "Outros"];
const SETORES = ["Juiz", "Gabinete", "Secretaria", "Contadoria", "CEJUSC", "Apoio", "Outros juízes", "Outros"];

export type FichaView = {
  id: string; setor: string; subsetor: string; nome: string; cargo: string; vinculo: string; coordena: boolean;
  atribuicoes: string; ramal: string; email: string; whatsapp: string; foto: string; ordem: string; apelido: string;
  dia: number; mes: number; ausencia: string; perfil: string; naoExibir: boolean; confirmado: string; msg: string;
  msgAprovada: string; obs: string;
};

function Msg({ e }: { e: Estado }) {
  return (
    <>
      {e.erro && <p className="erro" role="alert">{e.erro}</p>}
      {e.msg && <p className="pes-ok" role="status">{e.msg}</p>}
    </>
  );
}

const linhas = (s: string) => s.split(/;\s*/).filter(Boolean).join("\n");

/** Ficha completa: nova (sem f) ou edição. */
export function FormFicha({ f, eu }: { f?: FichaView; eu?: boolean }) {
  const [estado, acao, enviando] = useActionState<Estado, FormData>(salvarPessoa, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (estado.ok && !f) ref.current?.reset(); }, [estado, f]);
  const perfilExtra = f?.perfil && !PERFIS.includes(f.perfil) ? [f.perfil] : [];
  return (
    <form ref={ref} action={acao} className="pes-form">
      <input type="hidden" name="id" value={f?.id || ""} />
      <fieldset className="pes-grupo">
        <legend>Identificação e acesso</legend>
        <label className="campo"><span className="rot">Nome completo</span><input name="nome" className="ent" required maxLength={150} defaultValue={f?.nome} /></label>
        <label className="campo"><span className="rot">Como é chamado(a)</span><input name="apelido" className="ent" maxLength={60} defaultValue={f?.apelido} placeholder="Maria" /></label>
        <label className="campo"><span className="rot">E-mail da conta Google</span><input name="email" type="email" className="ent" maxLength={120} defaultValue={f?.email} disabled={eu} placeholder="nome@tjmg.jus.br" />{eu && <input type="hidden" name="email" value={f?.email} />}</label>
        <label className="campo"><span className="rot">Entra no portal como</span>
          <select name="perfil" className="ent" defaultValue={f?.perfil || ""} disabled={eu}>
            <option value="">Não entra no portal</option>
            {[...PERFIS, ...perfilExtra].map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          {eu && <input type="hidden" name="perfil" value={f?.perfil} />}
        </label>
      </fieldset>
      <fieldset className="pes-grupo">
        <legend>Lotação</legend>
        <label className="campo"><span className="rot">Setor</span>
          <input name="setor" className="ent" list="pes-setores" maxLength={60} defaultValue={f?.setor} />
        </label>
        <label className="campo"><span className="rot">Subsetor</span><input name="subsetor" className="ent" maxLength={80} defaultValue={f?.subsetor} placeholder="Cível, Criminal…" /></label>
        <label className="campo"><span className="rot">Cargo ou função</span><input name="cargo" className="ent" maxLength={100} defaultValue={f?.cargo} /></label>
        <label className="campo"><span className="rot">Vínculo</span><input name="vinculo" className="ent" maxLength={60} defaultValue={f?.vinculo} placeholder="Efetivo, Terceirizado, Estagiário…" /></label>
        <label className="campo pes-curto"><span className="rot">Ordem no organograma</span><input name="ordem" type="number" className="ent" min={0} max={9999} defaultValue={f?.ordem} /></label>
        <label className="pes-check"><input type="checkbox" name="coordena" defaultChecked={f?.coordena} /> Coordena o setor</label>
      </fieldset>
      <fieldset className="pes-grupo">
        <legend>Aniversário</legend>
        <label className="campo pes-curto"><span className="rot">Dia</span><input name="dia" type="number" className="ent" min={1} max={31} defaultValue={f?.dia || ""} /></label>
        <label className="campo pes-curto"><span className="rot">Mês</span><input name="mes" type="number" className="ent" min={1} max={12} defaultValue={f?.mes || ""} /></label>
        <label className="campo pes-largo"><span className="rot">Mensagem personalizada (opcional; precisa da sua aprovação na tela de aniversários)</span><textarea name="msg" className="ent" rows={2} maxLength={400} defaultValue={f?.msg} /></label>
        <label className="pes-check"><input type="checkbox" name="confirmar" defaultChecked={false} /> {f?.confirmado ? `Confirmado em ${f.confirmado}. Marque para confirmar de novo.` : "Confirmo o aniversário (a faixa de parabéns aparece para esta pessoa)"}</label>
        <label className="pes-check"><input type="checkbox" name="naoExibir" defaultChecked={f?.naoExibir} /> Não exibir aniversário</label>
      </fieldset>
      <fieldset className="pes-grupo">
        <legend>Trabalho e contato</legend>
        <label className="campo pes-largo"><span className="rot">Atribuições (uma por linha)</span><textarea name="atribuicoes" className="ent" rows={3} defaultValue={linhas(f?.atribuicoes || "")} /></label>
        <label className="campo pes-largo"><span className="rot">Na ausência, quem assume (uma frente por linha)</span><textarea name="ausencia" className="ent" rows={2} defaultValue={linhas(f?.ausencia || "")} /></label>
        <label className="campo"><span className="rot">Ramal</span><input name="ramal" className="ent" maxLength={30} defaultValue={f?.ramal} /></label>
        <label className="campo"><span className="rot">WhatsApp</span><input name="whatsapp" className="ent" maxLength={30} defaultValue={f?.whatsapp} placeholder="(31) 9…" /></label>
        <label className="campo pes-largo"><span className="rot">Foto (link do Drive, opcional)</span><input name="foto" className="ent" maxLength={300} defaultValue={f?.foto} /></label>
        <label className="campo pes-largo"><span className="rot">Observação (só você vê)</span><textarea name="obs" className="ent" rows={2} maxLength={500} defaultValue={f?.obs} /></label>
      </fieldset>
      <datalist id="pes-setores">{SETORES.map((s) => <option key={s} value={s} />)}</datalist>
      <div className="pes-acoes">
        <button type="submit" className="btn btn-principal" disabled={enviando}>{enviando ? "Salvando…" : f ? "Salvar ficha" : "Incluir pessoa"}</button>
        <Msg e={estado} />
      </div>
    </form>
  );
}

export function RemoverPessoa({ id, nome }: { id: string; nome: string }) {
  const [estado, acao, enviando] = useActionState<Estado, FormData>(removerPessoa, {});
  return (
    <form action={acao} className="pes-remover" onSubmit={(e) => { if (!window.confirm(`Remover ${nome}? Sai da equipe, dos aniversários e perde o acesso ao portal.`)) e.preventDefault(); }}>
      <input type="hidden" name="id" value={id} />
      <button type="submit" className="btn btn-linha pes-perigo" disabled={enviando || estado.ok}>{estado.ok ? "Removido" : "Remover pessoa"}</button>
      <Msg e={estado} />
    </form>
  );
}

export type AdvView = { email: string; nome: string; oab: string; incluido: string };

export function FormAdvogado({ a }: { a?: AdvView }) {
  const [estado, acao, enviando] = useActionState<Estado, FormData>(salvarAdvogado, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (estado.ok && !a) ref.current?.reset(); }, [estado, a]);
  const [num, uf] = (a?.oab || "").split("/");
  return (
    <form ref={ref} action={acao} className="pes-form pes-adv">
      <input type="hidden" name="op" value={a ? "editar" : "incluir"} />
      {a && <input type="hidden" name="emailAntigo" value={a.email} />}
      <label className="campo"><span className="rot">Nome completo</span><input name="nome" className="ent" required maxLength={150} defaultValue={a?.nome} /></label>
      <label className="campo"><span className="rot">E-mail da conta Google</span><input name="email" type="email" className="ent" required maxLength={120} defaultValue={a?.email} placeholder="nome@gmail.com" /></label>
      <label className="campo pes-curto"><span className="rot">Nº da OAB</span><input name="oab" className="ent" required maxLength={20} defaultValue={num} placeholder="123.456" /></label>
      <label className="campo pes-curto"><span className="rot">Seccional</span><input name="uf" className="ent" maxLength={2} defaultValue={uf || "MG"} /></label>
      <div className="pes-acoes">
        <button type="submit" className="btn btn-principal" disabled={enviando}>{enviando ? "Salvando…" : a ? "Salvar" : "Cadastrar advogado"}</button>
        <Msg e={estado} />
      </div>
    </form>
  );
}

export function RemoverAdvogado({ email, nome }: { email: string; nome: string }) {
  const [estado, acao, enviando] = useActionState<Estado, FormData>(removerAdvogado, {});
  return (
    <form action={acao} className="pes-remover" onSubmit={(e) => { if (!window.confirm(`Remover ${nome}? Deixa de agendar despacho e de indicar prioridades.`)) e.preventDefault(); }}>
      <input type="hidden" name="email" value={email} />
      <button type="submit" className="btn btn-linha pes-perigo" disabled={enviando || estado.ok}>{estado.ok ? "Removido" : "Remover"}</button>
      <Msg e={estado} />
    </form>
  );
}
