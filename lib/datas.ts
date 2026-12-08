import { TZ } from "./config";

/** "2026-12-03" no fuso de Brasília */
export function ymd(d: Date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

/** Início do dia (00:00 de Brasília) a partir de "AAAA-MM-DD". Brasil sem horário de verão desde 2019. */
export function startOfDay(ymdStr: string) {
  return new Date(`${ymdStr}T00:00:00-03:00`);
}

export function addDays(ymdStr: string, n: number) {
  const d = startOfDay(ymdStr);
  d.setUTCDate(d.getUTCDate() + n);
  return ymd(d);
}

export function hm(d: Date) {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(d);
}

/** horas decimais no fuso de Brasília (13:30 -> 13.5) */
export function hoursOf(d: Date) {
  const [h, m] = hm(d).split(":").map(Number);
  return h + m / 60;
}

export function longDate(ymdStr: string) {
  const s = new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" }).format(
    startOfDay(ymdStr),
  );
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function shortDate(d: Date) {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, day: "numeric", month: "short" }).format(d).replace(".", "");
}

export function monthName(m: number) {
  return new Intl.DateTimeFormat("pt-BR", { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2026, m - 1, 15)));
}

/** Lê "03/12/2026", "3/12/2026", "2026-12-03" ou número serial do Sheets. Devolve "AAAA-MM-DD" ou null. */
export function parseBrDate(v: string | undefined | null): string | null {
  if (!v) return null;
  const s = String(v).trim();
  let m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
  if (m) {
    const y = m[3].length === 2 ? "20" + m[3] : m[3];
    return `${y}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  }
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  if (/^\d{5}(\.\d+)?$/.test(s)) {
    const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(Number(s)) * 86400000);
    return d.toISOString().slice(0, 10);
  }
  return null;
}

export function ddmm(ymdStr: string) {
  const [, m, d] = ymdStr.split("-");
  return `${d}/${m}`;
}

export function saudacao(d: Date = new Date()) {
  const h = Number(new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, hour: "2-digit", hourCycle: "h23" }).format(d));
  return h < 5 ? "Boa noite" : h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
}

/** "há 25 min", "há 3 h", "ontem, 18:10", "3 dez, 14:30" */
export function quando(d: Date, agora: Date = new Date()) {
  const min = Math.round((agora.getTime() - d.getTime()) / 60000);
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  const hojeK = ymd(agora);
  const k = ymd(d);
  if (k === hojeK && min < 12 * 60) return `há ${Math.round(min / 60)} h`;
  const hora = hm(d);
  const semHora = hora === "00:00";
  if (k === hojeK) return semHora ? "hoje" : `hoje, ${hora}`;
  if (k === addDays(hojeK, -1)) return semHora ? "ontem" : `ontem, ${hora}`;
  return semHora ? shortDate(d) : `${shortDate(d)}, ${hora}`;
}
