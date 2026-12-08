/** Constantes e tipos da conferência de preparo (usados também no navegador). */

export const DIAS_ANTES = 15;
export const DIAS_ALERTA = 7;

export const ITENS = [
  { k: "partes", t: "Partes e advogados intimados" },
  { k: "mp", t: "Ministério Público e Defensoria intimados" },
  { k: "testemunhas", t: "Testemunhas intimadas (ou a cargo da parte)" },
  { k: "preso", t: "Réu preso: requisição, escolta ou vídeo com a unidade" },
  { k: "salas", t: "Salas passivas contatadas e link enviado" },
  { k: "link", t: "Link da sala virtual enviado a todos" },
  { k: "interprete", t: "Intérprete ou curador providenciado" },
  { k: "autos", t: "Autos conferidos (juntadas, pendências, mandados devolvidos)" },
] as const;
export type ItemK = (typeof ITENS)[number]["k"];
export type EstadoItem = "" | "ok" | "pendente" | "na";

export const PAPEIS = ["Parte autora", "Parte ré", "Réu", "Vítima", "Advogado(a)", "Testemunha", "Informante", "Perito", "Intérprete", "Outro"] as const;
export const FORMAS = ["Presencial", "Virtual", "Sala passiva", "Preso (vídeo/escolta)"] as const;
export const INTIMACAO = {
  pendente: "A intimar",
  expedida: "Expedida",
  intimado: "Intimado(a)",
  "nao-localizado": "Não localizado(a)",
  parte: "A cargo da parte",
  dispensado: "Dispensado(a)",
} as const;
export type Intimacao = keyof typeof INTIMACAO;

export type Participante = { papel: string; nome: string; forma: string; intimacao: Intimacao; obs: string };

export const SITUACOES = {
  pendente: "Sem conferência",
  conferencia: "Em conferência",
  pronta: "Pronta",
  risco: "Risco de redesignação",
} as const;
export type Situacao = keyof typeof SITUACOES;

export type Preparo = {
  id: string;
  responsavel: string;
  situacao: Situacao;
  itens: Partial<Record<ItemK, EstadoItem>>;
  participantes: Participante[];
  obs: string;
  atualizadoEm: string;
  atualizadoPor: string;
  historico: { em: string; por: string; acao: string }[];
};

