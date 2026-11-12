import type { ThemeSetting } from '../types';

/** Aceita o formato antigo ('LIGHT'|'DARK') e o novo ('light'|'dark'|'system'). */
export const normalizeTheme = (raw: unknown, fallback: ThemeSetting): ThemeSetting => {
  if (typeof raw !== 'string') return fallback;
  const v = raw.toLowerCase();
  return v === 'light' || v === 'dark' || v === 'system' ? v : fallback;
};

/**
 * Tema inicial a partir do que foi salvo.
 * 'LIGHT' (maiusculo) era o padrao antigo, nao uma escolha: se o antigo useTheme guardou
 * `localStorage.theme`, esse valor vence. Qualquer outro valor salvo vence o legado.
 */
export const resolveSavedTheme = (saved: unknown, legacy: string | null, fallback: ThemeSetting): ThemeSetting =>
  normalizeTheme(saved === 'LIGHT' && legacy ? legacy : (saved ?? legacy), fallback);
