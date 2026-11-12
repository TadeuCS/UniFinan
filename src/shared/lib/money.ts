export const MASKED_MONEY = 'R$ •••••';

export interface FormatMoneyOptions {
  /** Quando true, devolve o texto mascarado em vez do valor. */
  hidden?: boolean;
  /** Locale Intl (padrao pt-BR). A moeda e sempre BRL. */
  locale?: string;
  /** Prefixa "+" em valores positivos (para receitas). */
  signed?: boolean;
  /** Mostra centavos (padrao true). */
  cents?: boolean;
}

/** Formata um valor em reais. Nao depende de React: use `useMoney()` nos componentes. */
export const formatMoney = (value: number, opts: FormatMoneyOptions = {}): string => {
  if (opts.hidden) return MASKED_MONEY;
  const digits = opts.cents === false ? 0 : 2;
  const text = new Intl.NumberFormat(opts.locale || 'pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  }).format(Number.isFinite(value) ? value : 0);
  return opts.signed && value > 0 ? `+${text}` : text;
};
