import { useCallback } from 'react';
import { useApp } from '@app/providers/AppProvider';
import { formatMoney, MASKED_MONEY, type FormatMoneyOptions } from '@shared/lib/money';

/**
 * Formata valores em reais respeitando `settings.isBalanceHidden`.
 * Use em TODO valor monetario exibido: `const { money } = useMoney(); money(1234.5)` -> "R$ 1.234,50"
 * ou "R$ •••••" quando o saldo esta oculto. `money(v, { forceShow: true })` ignora a mascara
 * (ex.: campo de digitacao de valor).
 */
export const useMoney = () => {
  const { settings } = useApp();
  const hidden = settings.isBalanceHidden;
  const locale = settings.language;

  const money = useCallback(
    (value: number, opts: Omit<FormatMoneyOptions, 'hidden' | 'locale'> & { forceShow?: boolean } = {}) =>
      formatMoney(value, { ...opts, locale, hidden: hidden && !opts.forceShow }),
    [hidden, locale]
  );

  return { money, isHidden: hidden, masked: MASKED_MONEY };
};
