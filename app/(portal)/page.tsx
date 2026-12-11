import Link from "next/link";
import { Suspense } from "react";
import { getFila, getMural, getPauta, quemEstaFora } from "@/lib/dados";
import { ddmm, hm, longDate, monthName, saudacao, ymd } from "@/lib/datas";
import { seguro } from "@/lib/seguro";
import { getCompromissos, proximos, TIPOS_COMP } from "@/lib/compromissos";
import { aberta, comServidor, getProvidencias, ordenarProv } from "@/lib/providencias";
import { perfil } from "@/lib/papel";
import { getReacoes, resumir } from "@/lib/reacoes";
import { Reacoes } from "@/components/Reacoes";
import { AvisoHome } from "@/components/AvisoHome";
import { SISTEMAS } from "@/lib/conteudo";
import { getAudienciasPreparo, resumoPreparo } from "@/lib/preparo";
import { SITUACOES as SIT_PREP } from "@/lib/preparo-tipos";
import { TIPOS } from "@/lib/dados";
import { estadoDe } from "@/components/LinhaDoTempo";
import { getFotos } from "@/lib/fotos";
import { Carrossel } from "@/components/Fotos";
import { Calendario } from "@/components/Calendario";
import { addDays } from "@/lib/datas";
import { requireUser } from "@/lib/user";
import { ItemPedido } from "@/components/ItemPedido";
import { Noticias, NoticiasCarregando } from "@/components/Noticias";
import { Vazio } from "@/components/Vazio";
import { deHoje, getAniversariantes, getModo, getParabens, msgPadrao, recebeFaixa, textoDe } from "@/lib/aniversarios";
import { CartaoAniversario, FaixaParabens } from "@/components/Parabens";
import { IconeCaneta, IconeExterno, IconeSeta, IconeEscudo, IconeMonitor, IconeDocumento, IconePessoa, IconePredio } from "@/components/icones";
import { getUnidade } from "@/lib/unidade";

function Resumo({ n, proxima, rotulos }: { n: number; proxima?: Date; rotulos: string[] }) {
  const pauta = rotulos.length ? ` Pauta ${rotulos.join(", ").toLowerCase()}.` : "";
  if (n === 0) return <>Nenhuma audiência hoje.{pauta}</>;
  const qtd = <b>{n === 1 ? "1 compromisso" : `${n} compromissos`}</b>;
  if (!proxima) return <>{qtd} hoje, {n === 1 ? "já encerrado" : "todos encerrados"}.{pauta}</>;
  return (
    <>
      {qtd} hoje. O próximo é às <b className="tn">{hm(proxima)}</b>.{pauta}
    </>
  );
}

export default async function Inicio() {
  const hoje = ymd();
  const unidade = await getUnidade();
  const [user, pauta, fila, mural, comps] = await Promise.all([
    requireUser(),
    seguro(getPauta(hoje, 1)),
    seguro(getFila()),
    seguro(getMural()),
    seguro(getCompromissos()),
  ]);
  const [eu, provs, reacoes, preparo, fotos] = await Promise.all([perfil(user), seguro(getProvidencias()), getReacoes().catch(() => []), seguro(getAudienciasPreparo()), seguro(getFotos())]);
  const fotosQuadro = (fotos || []).filter((f) => f.situacao === "publicada").map((f) => ({ id: f.id, url: f.url, legenda: f.legenda, por: f.por, em: f.em }));
  const rp = preparo ? resumoPreparo(preparo.lista) : null;
  const meuEmail = user.email.toLowerCase();
  const minhasProv = ordenarProv((provs || []).filter((p) => comServidor(p) && p.para === eu.nome));
  // Juiz vê todas; chefia vê as que pediu. Cumpridas (para conferir) primeiro.
  const pedidasProv = eu.magistrado || eu.chefia
    ? (provs || []).filter((p) => aberta(p) && (eu.magistrado || p.por === eu.nome))
    : [];
  const pedidasOrd = [
    ...pedidasProv.filter((p) => p.situacao === "cumprida"),
    ...ordenarProv(pedidasProv.filter(comServidor)),
  ];
  const nConferir = pedidasProv.filter((p) => p.situacao === "cumprida").length;
  const SIT_CURTA: Record<string, string> = { pendente: "Pendente", andamento: "Em andamento", ajuste: "Em ajuste", cumprida: "Conferir" };
  const semana = comps ? proximos(comps).filter((c) => c.data <= addDays(hoje, 7)) : [];
  const dia = pauta?.dias[0];
  const [, mesAtual, diaAtual] = hoje.split("-").map(Number);
  const fora = mural ? quemEstaFora(mural.ferias, hoje) : null;
  const aniversarios = (mural?.aniversarios || []).filter((a) => a.mes === mesAtual).sort((a, b) => a.dia - b.dia);
  // Parabéns: só para quem tem e-mail na aba Aniversariantes e foi confirmado pelo administrador.
  const anivHoje = deHoje((await seguro(getAniversariantes())) || [], hoje).filter(recebeFaixa);
  const [parabens, modoParab] = anivHoje.length ? await Promise.all([getParabens().catch(() => []), getModo().catch(() => "na hora" as const)]) : [[], "na hora" as const];
  const souAniv = anivHoje.find((a) => a.email === meuEmail);
  const paraMim = souAniv ? parabens.filter((p) => p.data === hoje && p.para === meuEmail && p.situacao === "visivel") : [];
  const colegasAniv = anivHoje.filter((a) => a.email !== meuEmail);
  const padraoParab = souAniv ? await msgPadrao() : "";
  const iniciais = (n: string) => { const w = n.replace(/\(.*?\)/g, "").trim().split(/\s+/).filter(Boolean); return ((w[0]?.[0] || "") + (w.length > 1 ? w[w.length - 1][0] : "")).toUpperCase(); };
  const urgentes = fila?.pedidos.filter((p) => p.cor === "urgente").length || 0;
  const agoraMs = Date.now();
  const proxima = dia?.audiencias.find((a) => a.start.getTime() > agoraMs);

  const nPauta = dia?.audiencias.length;
  const nFila = fila?.pedidos.length;
  const nFora = fora?.agora.length;
  const atalhos = [
    ...SISTEMAS[0].links.map((l) => ({ ...l, icone: l.sigla === "SEEU" ? <IconeEscudo size={21} /> : l.sigla === "PJe" ? <IconeMonitor size={21} /> : <IconeDocumento size={21} /> })),
    ...SISTEMAS[1].links.map((l) => ({ ...l, icone: l.sigla === "BNMP" ? <IconePessoa size={21} /> : <IconePredio size={21} /> })),
  ];
  const provsVer = minhasProv.length ? minhasProv : pedidasOrd;

  const prepPorId = new Map((preparo?.lista || []).map((x) => [x.aud.id, x]));
  const nConferirPrep = rp ? rp.total - rp.prontas : 0;
  const SELOS: Record<string, [string, string, string]> = {
    eproc: ["ep", "#2F5D4C", "#E7EFEA"],
    PJe: ["PJ", "#2E4F7A", "#E6ECF4"],
    SEEU: ["SE", "#8E2F24", "#F5E6E3"],
    "2º grau": ["2º", "#5B4A7A", "#ECE8F3"],
    PDPJ: ["PD", "#8A5A12", "#F6EEDD"],
    BNMP: ["BN", "#3B3934", "#ECE9E2"],
  };
  const descSis = (l: { sigla?: string; desc: string }) =>
    l.sigla === "PDPJ" ? "SISBAJUD, RENAJUD e outros" : l.sigla === "2º grau" ? "Recursos no TJMG" : l.sigla === "eproc" ? "Processos eletrônicos" : l.sigla === "PJe" ? "Processos antigos" : l.sigla === "BNMP" ? "Mandados de prisão" : l.desc;

  return (
    <main className="pagina inicio c-inicio">
      <div className="c-cabeca">
        <div>
          <h1 className="c-titulo">
            {saudacao()}
            {eu.nome ? `, ${eu.nome.split(" ")[0]}` : user.firstName ? `, ${user.firstName}` : ""}.
          </h1>
          <p className="c-sub">
            <span className="c-data">{longDate(hoje)}.</span>{" "}
            {dia ? <Resumo n={dia.audiencias.length} proxima={proxima?.start} rotulos={dia.rotulos} /> : "A pauta não pôde ser carregada agora."}
          </p>
        </div>
        <div className="c-acoes">
          <Link href="/avisos" className="btn btn-linha">Aviso</Link>
          <Link href="/assinaturas/pedir" className="btn btn-urgente">
            <IconeCaneta size={16} />
            Assinatura
          </Link>
          <Link href="/providencias" className="btn btn-linha">Providência</Link>
          <Link href="/compromissos" className="btn btn-linha">Compromisso</Link>
          <Link href="/despachos/agendar" className="btn btn-linha">Despacho</Link>
          <Link href="/fotos" className="btn btn-linha">Foto da comarca</Link>
        </div>
      </div>

      {souAniv && (
        <FaixaParabens
          nome={(eu.nome || souAniv.nome).split(" ")[0]}
          dia={String(diaAtual).padStart(2, "0")}
          mes={monthName(mesAtual).toUpperCase()}
          texto={textoDe(souAniv, padraoParab)}
          mensagens={paraMim.filter((p) => p.texto).map((p) => ({ id: p.id, de: p.de, texto: p.texto, quando: p.quando.slice(-5) }))}
          semTexto={paraMim.filter((p) => !p.texto).map((p) => p.de.split(" ")[0])}
          chave={`parabens-${hoje}`}
        />
      )}
      {colegasAniv.map((a) => {
        const meu = parabens.find((p) => p.data === hoje && p.para === a.email && p.deEmail === meuEmail);
        return (
          <CartaoAniversario
            key={a.linha}
            linha={a.linha}
            nome={a.nome}
            setor={a.setor}
            iniciais={iniciais(a.nome)}
            enviado={Boolean(meu)}
            pendente={meu?.situacao === "pendente"}
            modoAprovar={modoParab === "aprovar"}
          />
        );
      })}

      <ul className="c-kpis">
        <li>
          <Link href="/pauta" className="c-kpi">
            <span className="c-kpi-r">Compromissos hoje</span>
            <span className="c-kpi-v tn">{nPauta ?? "–"}</span>
            <span className="c-kpi-n">{proxima ? `Próximo às ${hm(proxima.start)}` : nPauta ? "Todos encerrados" : "Pauta livre"}</span>
          </Link>
        </li>
        <li>
          <Link href="/assinaturas" className={`c-kpi${urgentes ? " urg" : ""}`}>
            <span className="c-kpi-r">Pedidos de assinatura</span>
            <span className="c-kpi-v tn">{nFila ?? "–"}</span>
            <span className="c-kpi-n">{urgentes ? `${urgentes} urgente${urgentes === 1 ? "" : "s"}` : nFila ? "Na fila" : "Fila em dia"}</span>
          </Link>
        </li>
        <li>
          <a href="#fora" className="c-kpi">
            <span className="c-kpi-r">Servidores de férias</span>
            <span className="c-kpi-v tn">{nFora ?? "–"}</span>
            <span className="c-kpi-n">{nFora ? fora!.agora.map((f) => f.nome.split(" ")[0]).join(", ") : "Equipe completa"}</span>
          </a>
        </li>
        <li>
          <Link href="/pauta/preparo" className={`c-kpi${rp?.alerta ? " atencao" : ""}`}>
            <span className="c-kpi-r">Preparo a conferir</span>
            <span className="c-kpi-v tn">{rp ? nConferirPrep : "–"}</span>
            <span className="c-kpi-n">{rp ? (rp.alerta ? `${rp.alerta} em até 7 dias` : "Próximos 15 dias") : "Não carregado"}</span>
          </Link>
        </li>
      </ul>

      <div className="c-grade">
        <div className="c-principal">
          <section aria-labelledby="pauta" className="painel">
            <div className="painel-topo">
              <h2 id="pauta">Pauta de hoje</h2>
              <Link href="/pauta">Próximas duas semanas</Link>
            </div>
            <div className="tabela-rolar">
              <table className="c-pauta">
                <thead>
                  <tr><th>Horário</th><th>Compromisso</th><th>Situação</th><th>Preparo</th></tr>
                </thead>
                <tbody>
                  <tr className="c-grupo"><td colSpan={4}>GABINETE{dia ? <span> {dia.audiencias.length === 1 ? "1 compromisso" : `${dia.audiencias.length} compromissos`}</span> : null}</td></tr>
                  {!dia && <tr><td colSpan={4} className="c-vazio erro">Não foi possível ler a agenda agora.</td></tr>}
                  {dia && dia.audiencias.length === 0 && <tr><td colSpan={4} className="c-vazio">Nenhum compromisso hoje.</td></tr>}
                  {dia?.audiencias.map((a) => {
                    const est = estadoDe(a, agoraMs);
                    const ehProx = proxima?.id === a.id;
                    const pr = prepPorId.get(a.id);
                    return (
                      <tr key={a.id} className={`${est}${ehProx ? " proxima" : ""}`}>
                        <td className="tn c-hora">{hm(a.start)}<small>{hm(a.end)}</small></td>
                        <td>{a.title}<small>{TIPOS[a.tipo]}</small></td>
                        <td><span className={`etq-c ${ehProx ? "verde" : est === "atual" ? "vermelho" : "cinza"}`}>{ehProx ? "Próxima" : est === "atual" ? "Agora" : est === "passou" ? "Encerrada" : "Agendada"}</span></td>
                        <td>
                          {pr ? (
                            <Link href="/pauta/preparo" className={`etq-c ${pr.prep.situacao === "pronta" ? "verde" : pr.prep.situacao === "risco" ? "vermelho" : "ambar"}`}>
                              {pr.prep.situacao === "pendente" && !pr.prep.responsavel ? "Sem responsável" : SIT_PREP[pr.prep.situacao]}
                            </Link>
                          ) : (
                            <span className="muted c-na">Não se aplica</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  <tr className="c-grupo"><td colSpan={4}>CEJUSC</td></tr>
                  <tr><td colSpan={4} className="c-vazio">A agenda do CEJUSC aparecerá aqui. Disponível em breve.</td></tr>
                </tbody>
              </table>
            </div>
          </section>

          {semana.length > 0 && (
            <section aria-labelledby="comps" className="painel comps-home">
              <div className="painel-topo">
                <h2 id="comps">Compromissos do juiz em 7 dias</h2>
                <Link href="/compromissos">Ver e registrar</Link>
              </div>
              <ul className="comps-lista painel-corpo">
                {semana.slice(0, 6).map((c) => (
                  <li key={c.id} className={c.data < hoje ? "atrasado" : ""}>
                    <span className="tn comps-q">
                      <b>{c.data === hoje ? "Hoje" : c.data === addDays(hoje, 1) ? "Amanhã" : ddmm(c.data)}</b>
                      {c.inicio ? ` ${c.inicio}` : ""}
                    </span>
                    <span>
                      <span className="comps-tipo">{TIPOS_COMP[c.tipo]}</span> {c.titulo}
                      {c.providencia && <span className="muted"> · {c.providencia}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="c-dupla">
            <section aria-labelledby="fila" className="painel">
              <div className="painel-topo">
                <h2 id="fila">Fila de assinaturas</h2>
                <Link href="/assinaturas">Ver fila</Link>
              </div>
              <div className="painel-corpo">
                {!fila && <Vazio tom="erro">Não foi possível ler a fila agora.</Vazio>}
                {fila?.pedidos.length === 0 && <Vazio tom="ok">Nenhum pedido pendente. Tudo assinado.</Vazio>}
                {fila?.pedidos.slice(0, 4).map((p, i) => <ItemPedido key={i} p={p} />)}
                {fila && fila.pedidos.length > 4 && <p className="muted mais-n">E mais {fila.pedidos.length - 4} na fila.</p>}
              </div>
            </section>

            <section aria-labelledby="provs" className="painel">
              <div className="painel-topo">
                <h2 id="provs">{minhasProv.length ? "Providências para você" : "Providências em aberto"}</h2>
                <Link href={minhasProv.length || !eu.chefia || eu.magistrado ? "/providencias" : "/chefia"}>Acompanhar</Link>
              </div>
              <div className="painel-corpo">
                {!provs && <Vazio tom="erro">Não foi possível ler as providências agora.</Vazio>}
                {provs && provsVer.length === 0 && <Vazio tom="ok">Nenhuma providência em aberto.</Vazio>}
                {provsVer.slice(0, 5).map((p) => {
                  const forte = p.situacao === "cumprida" || p.urgente || p.situacao === "ajuste";
                  return (
                    <div className="item" key={p.id}>
                      <div className="item-t">
                        <span className={`prov-sit ${forte ? "forte" : p.situacao === "andamento" ? "and" : ""}`}>
                          {p.urgente && p.situacao === "pendente" ? "Urgente" : SIT_CURTA[p.situacao] || p.situacao}
                        </span>{" "}
                        {!minhasProv.length && <b>{p.para.split(" ")[0]}</b>}
                        {!minhasProv.length && " · "}
                        {p.descricao}
                      </div>
                      <div className="item-m tn">
                        {[p.prazo ? `prazo ${ddmm(p.prazo)}` : "", p.processo].filter(Boolean).join(" · ") || `pedido em ${p.em.slice(0, 5)}`}
                      </div>
                    </div>
                  );
                })}
                {provsVer.length > 5 && <p className="muted mais-n">E mais {provsVer.length - 5}.</p>}
                {nConferir > 0 && !minhasProv.length && <p className="muted mais-n">{nConferir} cumprida{nConferir === 1 ? "" : "s"} para conferir.</p>}
              </div>
            </section>
          </div>

          <section aria-labelledby="avisos" className="painel avisos-home">
            <div className="painel-topo">
              <h2 id="avisos">Avisos do gabinete</h2>
              <Link href="/avisos">Enviar aviso</Link>
            </div>
            <div className="painel-corpo">
              {!mural && <Vazio tom="erro">Não foi possível ler os avisos agora.</Vazio>}
              {mural?.avisos.length === 0 && <Vazio tom="ok">Nenhum aviso novo.</Vazio>}
              {mural?.avisos.slice(0, 4).map((a, i) => {
                const r = a.id ? resumir(reacoes, a.id, meuEmail) : null;
                const reagi = r ? Object.values(r.porEmoji).some((e) => e.meu) : true;
                return (
                  <AvisoHome
                    key={a.id || i}
                    data={a.data ? longDate(a.data).replace(/^[^,]+, /, "") : ""}
                    categoria={a.categoria}
                    titulo={a.titulo}
                    texto={a.texto}
                    naoLido={!reagi}
                    abertoInicial={i === 0}
                  >
                    {a.id && r && <Reacoes aviso={a.id} inicial={r.porEmoji} eu={eu.nome.split(" ")[0]} />}
                  </AvisoHome>
                );
              })}
            </div>
          </section>

          <section aria-labelledby="fotos" className="painel fotos-home">
            <div className="painel-topo">
              <h2 id="fotos">Fotos da comarca</h2>
              <Link href="/fotos">Enviar foto</Link>
            </div>
            <div className="painel-corpo">
              {fotosQuadro.length > 0 ? (
                <Carrossel fotos={fotosQuadro} />
              ) : (
                <Link href="/fotos" className="foto-vazio">Ainda não há fotos no quadro. <b>Envie a primeira</b></Link>
              )}
            </div>
          </section>

        </div>

        <aside className="c-lateral" aria-label="Consulta rápida">
          {rp && rp.total > 0 && (
            <Link href="/pauta/preparo" className="painel c-anel" aria-label={`Preparo das audiências: ${rp.prontas} de ${rp.total} prontas`}>
              <svg width="84" height="84" viewBox="0 0 36 36" aria-hidden="true">
                <circle cx="18" cy="18" r="15.9" fill="none" stroke="#EDEDED" strokeWidth="3.5" />
                <circle cx="18" cy="18" r="15.9" fill="none" stroke={rp.alerta ? "#C2180A" : "#1351B4"} strokeWidth="3.5" strokeDasharray={`${Math.round((rp.prontas / rp.total) * 100)} 100`} transform="rotate(-90 18 18)" />
                <text x="18" y="20.5" textAnchor="middle" fontSize="8" fontWeight="700" fill="#071D41">{rp.prontas}/{rp.total}</text>
              </svg>
              <span>
                <b>Preparo das audiências</b>
                <small>{rp.total === rp.prontas ? "Todas prontas" : `${rp.prontas} de ${rp.total} prontas`}{rp.alerta ? ` · ${rp.alerta} em até 7 dias` : ""}</small>
                <em>Conferir →</em>
              </span>
            </Link>
          )}
          <section aria-labelledby="sistemas" className="painel">
            <div className="painel-topo">
              <h2 id="sistemas">Sistemas</h2>
              <span className="muted c-nota">Abrem em nova aba</span>
            </div>
            <div className="c-sis">
              {atalhos.map((l) => {
                const [sig, cor, fundo] = SELOS[l.sigla || ""] || [String(l.sigla || l.nome).slice(0, 2), "#3B3934", "#ECE9E2"];
                return (
                  <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" className="c-sis-item">
                    <span className="c-sis-topo">
                      <span className="c-selo" style={{ color: cor, background: fundo, borderColor: cor + "33" }} aria-hidden="true">{sig}</span>
                      <IconeExterno size={13} />
                    </span>
                    <b>{l.sigla === "2º grau" ? "eproc 2º grau" : l.sigla}</b>
                    <span>{descSis(l)}</span>
                  </a>
                );
              })}
            </div>
            <Link href="/sistemas" className="painel-pe">Todos os sistemas e serviços <IconeSeta size={14} /></Link>
          </section>

          <section aria-labelledby="calendario" className="painel cal-home">
            <div className="painel-topo">
              <h2 id="calendario">Feriados, plantões e férias</h2>
            </div>
            <div className="painel-corpo">
              <Calendario
                hoje={hoje}
                ferias={(mural?.ferias || []).map((f) => ({ nome: f.nome, inicio: f.inicio, fim: f.fim, substituto: f.substituto }))}
                aniversarios={(mural?.aniversarios || []).map((a) => ({ nome: a.nome, dia: a.dia, mes: a.mes }))}
                extras={unidade.eventos}
              />
            </div>
          </section>

          <section aria-labelledby="fora" className="painel equipe">
            <div className="painel-topo">
              <h2 id="fora">Equipe</h2>
              <Link href="/equipe">Organograma</Link>
            </div>
            <div className="painel-corpo">
              {!fora && <Vazio tom="erro">Não foi possível ler a escala agora.</Vazio>}
              {fora && (
                <div className={`eq-hoje${fora.agora.length ? "" : " ok"}`}>
                  <i aria-hidden="true" className={`c-ponto${fora.agora.length ? " ambar" : ""}`} />
                  {fora.agora.length === 0
                    ? "Equipe completa hoje."
                    : fora.agora.map((f, i) => (
                        <span key={f.nome + f.inicio}>
                          {i ? "; " : ""}
                          <b>{f.nome}</b> de férias até {ddmm(f.fim)}
                          {f.substituto ? <> · responde <b>{f.substituto.split(";").map((x) => x.trim()).filter(Boolean).join(", ")}</b></> : null}
                        </span>
                      ))}
                </div>
              )}
              {fora && (
                <>
                  <h3 className="c-h3">Próximas férias</h3>
                  {fora.proximas.length === 0 && <Vazio>Nenhuma férias marcada para os próximos 60 dias.</Vazio>}
                  {fora.proximas.slice(0, 5).map((f) => (
                    <div className="eq-prox" key={f.nome + f.inicio}>
                      <span>
                        <b>{f.nome}</b>
                        {f.substituto ? <span className="muted"> · responde {f.substituto.split(";").map((x) => x.trim()).filter(Boolean).join(", ")}</span> : null}
                      </span>
                      <span className="eq-datas tn">{ddmm(f.inicio)} a {ddmm(f.fim)}</span>
                    </div>
                  ))}
                </>
              )}
              <h3 className="c-h3">Aniversários em {monthName(mesAtual)}</h3>
              {aniversarios.length === 0 && <Vazio>Nenhum aniversário cadastrado neste mês.</Vazio>}
              {aniversarios.map((a) => {
                const ehHoje = a.dia === diaAtual;
                return (
                  <div className={`eq-prox aniv ${ehHoje ? "aniv-hoje" : ""}`} key={a.nome}>
                    <span>
                      <b>{a.nome}</b>
                      {ehHoje ? <span className="aniv-tag">hoje</span> : a.setor ? <span className="muted">, {a.setor.toLowerCase()}</span> : null}
                    </span>
                    <span className="eq-datas tn">{String(a.dia).padStart(2, "0")}/{String(mesAtual).padStart(2, "0")}</span>
                  </div>
                );
              })}
            </div>
          </section>


        </aside>
      </div>

      <section aria-labelledby="noticias" className="painel noticias-home noticias-largo">
            <div className="painel-topo">
              <h2 id="noticias">Notícias dos tribunais</h2>
            </div>
            <div className="painel-corpo">
              <Suspense fallback={<NoticiasCarregando />}>
                <Noticias />
              </Suspense>
            </div>
          </section>
    </main>
  );
}

