// Utilitarios de data LOCAL (sem deslocamento de fuso).
// Problema que resolvem: `new Date('2026-05-10')` e meia-noite UTC, o que em UTC-3
// aparece como o dia anterior. Use estas funcoes em formularios e filtros.

export type DateFrequency = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';

const pad = (n: number) => String(n).padStart(2, '0');

/** Data local no formato AAAA-MM-DD (valor de <input type="date">). */
export const toLocalISODate = (d: Date = new Date()): string =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/**
 * Converte 'AAAA-MM-DD' em Date local ao MEIO-DIA (evita virar o dia por fuso/horario de verao).
 * Para qualquer outra string ISO, equivale a `new Date(s)`.
 */
export const parseLocalDate = (s: string): Date => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return new Date(s);
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0, 0);
};

/** Valor a gravar em `Transaction.date` a partir de um AAAA-MM-DD local (ISO UTC do meio-dia local). */
export const localDateToStorageISO = (s: string): string => parseLocalDate(s).toISOString();

const LEGACY_UTC_MIDNIGHT = /^(\d{4}-\d{2}-\d{2})T00:00:00(\.0+)?(Z|\+00:00)$/;

/**
 * Dia (AAAA-MM-DD) que o usuario pretendia para uma data gravada.
 * Datas legadas gravadas como meia-noite UTC (`new Date('AAAA-MM-DD').toISOString()`) usam a parte da data.
 * Demais datas usam o dia local.
 */
export const dayOf = (stored: string): string => {
  const legacy = LEGACY_UTC_MIDNIGHT.exec(stored);
  if (legacy) return legacy[1];
  if (/^\d{4}-\d{2}-\d{2}$/.test(stored)) return stored;
  return toLocalISODate(new Date(stored));
};

/** Migra uma data legada (meia-noite UTC) para o formato atual (meio-dia local). Outras datas passam intactas. */
export const normalizeStoredDate = (stored: string): string =>
  LEGACY_UTC_MIDNIGHT.test(stored) || /^\d{4}-\d{2}-\d{2}$/.test(stored)
    ? localDateToStorageISO(dayOf(stored))
    : stored;

/** Date local (meio-dia) do dia pretendido de uma data gravada. */
export const storedToLocalDate = (stored: string): Date => parseLocalDate(dayOf(stored));

/** Soma `n` periodos; em meses, mantem o dia e ajusta para o ultimo dia do mes quando preciso (31/01 + 1 mes = 28/02). */
export const addPeriod = (date: Date, frequency: DateFrequency, n: number): Date => {
  const d = new Date(date);
  if (frequency === 'DAILY') {
    d.setDate(d.getDate() + n);
    return d;
  }
  if (frequency === 'WEEKLY') {
    d.setDate(d.getDate() + 7 * n);
    return d;
  }
  const months = frequency === 'YEARLY' ? 12 * n : n;
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, lastDay));
  return d;
};

/** Ultimo dia valido do mes para um dia de fechamento/vencimento (ex.: dia 31 em fevereiro vira 28). */
export const clampDayOfMonth = (year: number, month: number, day: number): Date =>
  new Date(year, month, Math.min(day, new Date(year, month + 1, 0).getDate()));

/** Inicio do mes (inclusivo) e inicio do mes seguinte (exclusivo): use `start <= d && d < next`. */
export const monthRange = (ref: Date): { start: Date; next: Date } => ({
  start: new Date(ref.getFullYear(), ref.getMonth(), 1),
  next: new Date(ref.getFullYear(), ref.getMonth() + 1, 1)
});
