/** Textos fixos do portal. Para mudar um texto, edite aqui. */

export const URGENCIAS = [
  {
    nome: "Réu preso / alvará de soltura",
    cor: "urgente",
    quando: "Soltura, prisão, custódia, qualquer ato que envolva liberdade",
    prazo: "Imediato. O juiz recebe aviso por e-mail.",
  },
  {
    nome: "Liminar / tutela de urgência",
    cor: "urgente",
    quando: "Tutela de urgência, medida protetiva, saúde, risco de perecimento",
    prazo: "Imediato. O juiz recebe aviso por e-mail.",
  },
  {
    nome: "Prazo vence hoje",
    cor: "hoje",
    quando: "Ato que perde o efeito se não sair hoje",
    prazo: "No mesmo dia. O juiz recebe aviso por e-mail.",
  },
  {
    nome: "Audiência próxima",
    cor: "normal",
    quando: "Intimações, ofícios e mandados para audiência nos próximos dias",
    prazo: "Próxima rodada",
  },
  { nome: "Normal", cor: "normal", quando: "Todo o restante", prazo: "Próxima rodada" },
] as const;

export const RODADAS = "[10h, 14h e 17h — a definir pelo juízo]";

export const REGRAS_GERAIS = [
  "Ato ordinatório é a movimentação feita de ofício pela Secretaria, sem despacho, nas hipóteses do art. 64 do Código de Normas (Prov. CGJ nº 355/2018). Ele é sempre certificado nos autos e pode ser revisto pelo juiz.",
  "Ordem expressa no processo prevalece. Se a decisão mandou “certifique-se e façam-se conclusos”, faz-se conclusão.",
  "O ato ordinatório não decide. Não defere, não indefere, não escolhe entre alternativas e não fixa prazo que a lei ou o juiz não fixaram. Nesses casos, conclusão.",
  "Atos que independem de despacho devem ser praticados em até 5 dias do ato anterior (art. 64, § 1º).",
  "Réu preso vai sempre à frente da fila e leva a marca de URGENTE.",
];

/** atualizado: data "AAAA-MM-DD" da última mudança; aparece a etiqueta "Atualizado em" por 30 dias. */
export type Diretriz = { cod: string; titulo: string; texto: string; atualizado?: string };

export const CRIMINAL: Diretriz[] = [
  { cod: "D1", titulo: "Citação ou intimação negativa do réu", texto: "Intimar o Ministério Público para manifestação. Não decidir edital, pesquisa de endereço nem art. 366 — isso vem depois, a pedido do MP." },
  { cod: "D2", titulo: "Redesignação de audiência no CEJUSC", texto: "Por certidão da Secretaria, com nova data e horário tirados da pauta do CEJUSC, e as intimações necessárias. Não vale para AIJ e outras audiências presididas pelo juiz." },
  { cod: "D3", titulo: "Carta precatória sem devolução há mais de 60 dias", texto: "Ofício de cobrança ao juízo deprecado, pedindo a devolução ou informações." },
  { cod: "D4", titulo: "Pedido da defesa", texto: "Vista ao MP antes da conclusão. Não se aplica à resposta à acusação (vai conclusa direto) nem a petição sem pedido (só juntada). Pedido de liberdade de réu preso: vista ao MP com marca de URGENTE." },
  { cod: "D5", titulo: "Processo parado há mais de 60 dias com prazo vencido", texto: "Certidão de decurso e reiteração do mesmo ato, uma única vez. Se já foi reiterado, certidão e conclusão. Não se aplica ao prazo de resposta à acusação." },
  { cod: "D6", titulo: "Réu sem condições de constituir advogado", texto: "Certidão de nomeação de defensor dativo, pela ordem da lista da OAB/MG, e intimação do nomeado (aceite em 5 dias; resposta à acusação em 10)." },
  { cod: "D7", titulo: "Sentença — réu com advogado constituído", texto: "Intimação somente do advogado (art. 392, II, CPP). Intimados advogado e MP e decorridos os prazos, certifica-se o trânsito. Réu com dativo ou Defensoria continua sendo intimado pessoalmente." },
  { cod: "D8", titulo: "Condenação transitada em julgado", texto: "Remessa à Contadoria (custas e multa) e, com o cálculo, guia de execução definitiva e comunicações." },
  { cod: "D9", titulo: "Possível prescrição", texto: "Certidão com os dados objetivos (pena, marcos, suspensões) e intimação do MP em 15 dias. Até a decisão, não se certifica trânsito nem se expede guia." },
  { cod: "", titulo: "Intimação das partes no crime", texto: "Réu, vítima e testemunhas: sempre por oficial de justiça. Advogados e Defensoria: pelo sistema." },
];

export const CIVEL: Diretriz[] = [
  { cod: "C1", titulo: "Citação ou intimação negativa", texto: "Intimar a parte interessada para se manifestar e informar novo endereço (10 dias para exequente; nos demais casos, 5 dias). Informado endereço novo, expede-se nova diligência sem despacho." },
  { cod: "C2", titulo: "Redesignação de audiência de conciliação", texto: "Sempre por certidão, sem conclusão, com data da pauta do CEJUSC." },
  { cod: "C3", titulo: "Carta precatória", texto: "Fica à disposição da parte para distribuir e comprovar em 15 dias (salvo dativo, Defensoria, MP ou Fazenda). Prazo vencido sem devolução: ofício ao deprecado." },
  { cod: "C4", titulo: "Pedido de parte em feito com MP", texto: "Vista ao MP por 30 dias antes da conclusão. Pedido urgente vai concluso de imediato." },
  { cod: "C5", titulo: "Expediente sem resposta há mais de 60 dias", texto: "Certidão e reiteração uma única vez. Já reiterado: certidão e conclusão." },
  { cod: "C6", titulo: "Curador especial e advogado dativo", texto: "A Secretaria só nomeia se a decisão já determinou. Sem ordem judicial, conclusão." },
  { cod: "C7", titulo: "Intimação da sentença e trânsito", texto: "Advogado constituído: pelo DJe. Revel sem advogado: não se intima, o prazo corre da publicação. Decorridos os prazos, certidão de trânsito." },
  { cod: "C8", titulo: "Sentença transitada", texto: "Contadoria, depois intimação do sucumbente para pagar em 15 dias; não pago, CNPDP. Beneficiário da gratuidade: não se expede, certifica-se." },
  { cod: "C9", titulo: "Embargos de declaração", texto: "Sempre intimar primeiro a parte contrária (5 dias), com ou sem efeito modificativo. Depois, conclusão." },
  { cod: "C10", titulo: "Contestação e réplica", texto: "Intimar as partes (e o MP, se intervier) para especificar provas. Especificadas, conclusão para saneamento." },
  { cod: "C11", titulo: "Revelia decretada", texto: "O réu revel sem advogado não é intimado de nenhum ato; os prazos correm da publicação." },
  { cod: "C12", titulo: "Perito do AJG inerte", texto: "Certificar a inércia e encaminhar a 07 - Expedir Documentos para nova nomeação, sem conclusão." },
];

export const ORIENTACOES_VALIDADAS = false;

export type Pergunta = { p: string; r: string };
export const DUVIDAS: { grupo: string; itens: Pergunta[] }[] = [
  {
    grupo: "Assinaturas",
    itens: [
      { p: "Preciso que o juiz assine algo urgente. O que faço?", r: "Deixe o documento pronto no sistema e preencha o pedido em “Pedir assinatura”, marcando a urgência correta. Réu preso, liminar e prazo do dia geram aviso imediato ao juiz." },
      { p: "Posso mandar mensagem no WhatsApp além do pedido?", r: "Não é necessário. O pedido já avisa o juiz nos casos urgentes. Pedidos fora do portal não entram na fila." },
      { p: "O que conta como urgente?", r: "Réu preso ou alvará de soltura, liminar ou tutela de urgência, e prazo que vence hoje. Audiência próxima tem prioridade, mas entra na rodada normal." },
    ],
  },
  {
    grupo: "Atos ordinatórios",
    itens: [
      { p: "Como sei se posso fazer por ato ordinatório ou se preciso concluir?", r: "Se a hipótese está no art. 64 do Código de Normas ou nas orientações do juízo e não exige decisão (deferir, indeferir, escolher, fixar prazo novo), a Secretaria pratica. Na dúvida, conclusão." },
      { p: "A decisão mandou concluir, mas o caso caberia ato ordinatório. E agora?", r: "Cumpre-se a ordem do processo: certidão e conclusão. A ordem expressa prevalece. Exceção: redesignação de audiência de conciliação no cível, sempre por certidão." },
      { p: "Citação negativa: faço despacho de pesquisa de endereço?", r: "Não. No crime, intima-se o MP (D1). No cível, intima-se a parte interessada para informar novo endereço (C1). Pesquisa, edital e WhatsApp dependem de pedido e de decisão." },
      { p: "Preciso de despacho para redesignar audiência do CEJUSC?", r: "Não. Redesigna-se por certidão, com data da pauta do CEJUSC (D2 e C2). AIJ e audiências presididas pelo juiz não entram nessa regra." },
      { p: "Ofício ou mandado sem resposta há meses. Reitero?", r: "Sim, uma única vez, com o mesmo prazo (D5 e C5). Se já foi reiterado, certidão e conclusão relatando as tentativas." },
    ],
  },
  {
    grupo: "Crime",
    itens: [
      { p: "Como intimo réu, vítima e testemunha?", r: "Sempre por oficial de justiça. Advogados e Defensoria, pelo sistema." },
      { p: "Réu com advogado constituído: intimo pessoalmente da sentença?", r: "Não. Basta o advogado (art. 392, II, CPP). Intimados advogado e MP e decorridos os prazos, certifica-se o trânsito (D7)." },
      { p: "A defesa fez um pedido. Concluo direto?", r: "Não. Abre-se vista ao MP antes (D4). Exceção: resposta à acusação, que vai conclusa direto." },
      { p: "Percebi que o crime pode estar prescrito. O que faço?", r: "Certidão com os dados objetivos e intimação do MP em 15 dias (D9). Não certifique trânsito nem expeça guia até a decisão." },
    ],
  },
  {
    grupo: "Cível",
    itens: [
      { p: "Embargos de declaração: concluo direto?", r: "Não. Intime primeiro a parte contrária em 5 dias, com ou sem pedido de efeito modificativo (C9)." },
      { p: "Réu revel: preciso intimá-lo dos atos?", r: "Não, se a revelia foi decretada e ele não tem advogado. Os prazos correm da publicação (C11)." },
      { p: "O perito do AJG não responde. O que faço?", r: "Certifique a inércia e encaminhe para 07 - Expedir Documentos, para nova nomeação, sem concluir (C12)." },
    ],
  },
];

export type Link = { nome: string; desc: string; url: string; sigla?: string; destaque?: boolean };
export const SISTEMAS: { grupo: string; links: Link[] }[] = [
  {
    grupo: "Sistemas processuais",
    links: [
      { sigla: "eproc", destaque: true, nome: "eproc 1º grau", desc: "Sistema processual do TJMG", url: "https://eproc1g.tjmg.jus.br/eproc/" },
      { sigla: "PJe", nome: "PJe TJMG 1º grau", desc: "Processos ainda não migrados", url: "https://pje.tjmg.jus.br/pje/login.seam" },
      { sigla: "SEEU", nome: "SEEU", desc: "Execução penal", url: "https://seeu.pje.jus.br/seeu/" },
      { sigla: "2º grau", nome: "eproc 2º grau", desc: "Recursos e ações originárias", url: "https://eproc2g.tjmg.jus.br/" },
    ],
  },
  {
    grupo: "Sistemas do CNJ",
    links: [
      { sigla: "PDPJ", nome: "PDPJ Marketplace", desc: "SISBAJUD, RENAJUD, SNA e outros", url: "https://marketplace.pdpj.jus.br/" },
      { sigla: "BNMP", nome: "BNMP", desc: "Banco Nacional de Medidas Penais e Prisões", url: "https://portalbnmp.cnj.jus.br/" },
    ],
  },
  {
    grupo: "Precedentes e jurisprudência",
    links: [
      { sigla: "TJMG", nome: "Enciclopédia de Precedentes", desc: "Precedentes qualificados do TJMG, STJ e STF (NUGEPNAC)", url: "https://tjmg.jus.br/portal-tjmg/institucional/nugepnac/nac/enciclopedia-de-precedentes.htm" },
      { sigla: "STJ", nome: "Informativos do STJ", desc: "Informativo de Jurisprudência", url: "https://processo.stj.jus.br/jurisprudencia/externo/informativo/" },
      { sigla: "STF", nome: "Informativos do STF", desc: "Informativo semanal de jurisprudência", url: "https://portal.stf.jus.br/textos/verTexto.asp?servico=informativoSTF" },
      { sigla: "Temas", nome: "Temas Repetitivos do STJ", desc: "Pesquisa de recursos repetitivos", url: "https://processo.stj.jus.br/repetitivos/temas_repetitivos/" },
      { sigla: "RG", nome: "Repercussão Geral do STF", desc: "Pesquisa de temas de repercussão geral", url: "https://portal.stf.jus.br/jurisprudenciaRepercussao/pesquisarProcesso.asp" },
    ],
  },
  {
    grupo: "TJMG, normas e capacitação",
    links: [
      { sigla: "TJMG", nome: "Portal TJMG", desc: "Notícias, atos normativos, serviços", url: "https://www.tjmg.jus.br/" },
      { sigla: "CGJ", nome: "Corregedoria-Geral de Justiça", desc: "Código de Normas do Foro Judicial (Prov. 355/2018)", url: "https://www.tjmg.jus.br/portal-tjmg/institucional/corregedoria/" },
      { sigla: "Ajuda", nome: "eproc: manuais e suporte", desc: "Tutoriais, dúvidas frequentes, cronograma", url: "https://www.tjmg.jus.br/portal-tjmg/processos/eproc/" },
      { sigla: "EJEF", nome: "SIGA EJEF", desc: "Cursos e capacitação", url: "https://siga.tjmg.jus.br/" },
    ],
  },
];

export const ATALHOS = SISTEMAS[0].links.slice(0, 3).concat(SISTEMAS[1].links);

export type Contato = { nome: string; tel: string; email: string; obs?: string };
export const CONTATOS: { grupo: string; itens: Contato[] }[] = [
  {
    grupo: "Sistema de justiça",
    itens: [
      { nome: "Ministério Público — Promotoria de Justiça da comarca", tel: "", email: "" },
      { nome: "Defensoria Pública", tel: "", email: "" },
      { nome: "CEJUSC", tel: "", email: "" },
      { nome: "Oficiais de justiça (central de mandados)", tel: "", email: "" },
    ],
  },
  {
    grupo: "Segurança e custódia",
    itens: [
      { nome: "Delegacia de Polícia Civil", tel: "", email: "" },
      { nome: "Polícia Militar", tel: "", email: "" },
      { nome: "Presídio / unidade prisional", tel: "", email: "", obs: "Alvarás, escoltas, apresentação de presos" },
      { nome: "Central de monitoração eletrônica", tel: "", email: "" },
    ],
  },
  {
    grupo: "Rede de proteção",
    itens: [
      { nome: "Conselho Tutelar", tel: "", email: "" },
      { nome: "CREAS / CRAS", tel: "", email: "" },
    ],
  },
  {
    grupo: "Fórum",
    itens: [
      { nome: "Secretaria da Vara Única", tel: "", email: "" },
      { nome: "Gabinete", tel: "", email: "" },
      { nome: "Suporte de informática (TJMG)", tel: "", email: "" },
    ],
  },
];

export type Modelo = { nome: string; sigla: string; desc: string; url: string; atualizado?: string };
export const MODELOS: Modelo[] = [
  { sigla: "Cível", nome: "Modelos cíveis", desc: "Atos ordinatórios, citação, intimação, ofícios, alvarás, cumprimento de sentença", url: "" },
  { sigla: "Crime", nome: "Modelos criminais", desc: "Citação, intimação, mandados, cartas precatórias, ofícios à delegacia", url: "" },
  { sigla: "SEEU", nome: "Execução penal", desc: "SEEU: guias, ofícios ao presídio, intimações, certidões", url: "" },
  { sigla: "IP", nome: "Inquérito e Juiz das Garantias", desc: "ANPP, CEJUSC, destinação de bens, ofícios", url: "" },
  { sigla: "Geral", nome: "Certidões e expedientes gerais", desc: "Certidões de decurso, de trânsito, de remessa; e-mails padrão", url: "" },
];

export const PLANTAO = { nome: "", telefone: "" };
