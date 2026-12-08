/**
 * Calendário da comarca: feriados, suspensões de expediente e plantões.
 * Aqui ficam só os feriados nacionais e as regras do TJMG. Plantões e feriados do município
 * vêm da aba "Unidade" da planilha. Fontes: feriados nacionais de 2026-2027; regras de suspensão do TJMG (Carnaval e Semana Santa com 3 dias,
 * Dia da Justiça, recesso de 20/12 a 6/1). Confira sempre as portarias do TJMG.
 */

export type TipoDia = "feriado" | "suspensao" | "plantao" | "recesso" | "municipal";
export type Evento = { inicio: string; fim?: string; tipo: TipoDia; nome: string };

export const ROTULO_TIPO: Record<TipoDia, string> = {
  feriado: "Feriado",
  municipal: "Feriado municipal",
  suspensao: "Sem expediente forense",
  recesso: "Recesso forense",
  plantao: "Plantão da comarca",
};

export const EVENTOS: Evento[] = [
  // Dezembro de 2026
  { inicio: "2026-12-08", tipo: "suspensao", nome: "Dia da Justiça" },
  { inicio: "2026-12-20", fim: "2027-01-06", tipo: "recesso", nome: "Recesso forense" },
  { inicio: "2026-12-25", tipo: "feriado", nome: "Natal" },

  // 2027
  { inicio: "2027-01-01", tipo: "feriado", nome: "Ano-Novo" },
  { inicio: "2027-02-08", fim: "2027-02-10", tipo: "suspensao", nome: "Carnaval" },
  { inicio: "2027-03-24", fim: "2027-03-25", tipo: "suspensao", nome: "Semana Santa" },
  { inicio: "2027-03-26", tipo: "feriado", nome: "Sexta-feira da Paixão" },
  { inicio: "2027-04-21", tipo: "feriado", nome: "Tiradentes" },
  { inicio: "2027-05-01", tipo: "feriado", nome: "Dia do Trabalho" },
  { inicio: "2027-05-27", tipo: "suspensao", nome: "Corpus Christi (confirmar portaria da comarca)" },
  { inicio: "2027-09-07", tipo: "feriado", nome: "Independência do Brasil" },
  { inicio: "2027-10-12", tipo: "feriado", nome: "Nossa Senhora Aparecida" },
  { inicio: "2027-11-02", tipo: "feriado", nome: "Finados" },
  { inicio: "2027-11-15", tipo: "feriado", nome: "Proclamação da República" },
  { inicio: "2027-11-20", tipo: "feriado", nome: "Consciência Negra" },
  { inicio: "2027-12-08", tipo: "suspensao", nome: "Dia da Justiça" },
  { inicio: "2027-12-20", fim: "2028-01-06", tipo: "recesso", nome: "Recesso forense" },
  { inicio: "2027-12-25", tipo: "feriado", nome: "Natal" },
];

/** Eventos que cobrem um dia (aaaa-mm-dd). */
export function eventosDoDia(d: string): Evento[] {
  return EVENTOS.filter((e) => d >= e.inicio && d <= (e.fim || e.inicio));
}
