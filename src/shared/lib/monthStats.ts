// Estatisticas do mes (puras). Usadas por useFinancialStats.
import type { Account, Transaction } from '../types';
import { dayOf, monthRange, parseLocalDate } from './date';
import { isInvoiceSettlement, pendingCashDelta, realizedLiquidDelta, round2 } from './finance';

export interface MonthStats {
  currentLiquidBalance: number;
  realizedIncome: number;
  realizedExpense: number;
  pendingIncome: number;
  pendingExpense: number;
  totalIncome: number;
  totalExpense: number;
  finalBalance: number;
  balanceResult: number;
}

export const isLiquidAccount = (a: Account | undefined): boolean => !!a && (a.type === 'CHECKING' || a.type === 'CASH');

/** Receita/despesa "de competencia": o que entra em totais, graficos e orcamentos (B10). */
export const countsAsFlow = (t: Transaction, isLiquid: (accountId: string) => boolean): boolean =>
  t.type !== 'TRANSFER' && !isInvoiceSettlement(t) && (!!t.creditCardId || isLiquid(t.accountId));

/**
 * Totais do mes selecionado.
 * - receita/despesa: compra no cartao conta no dia da compra; fatura e pagamento de fatura NAO contam
 *   (senao o mesmo gasto apareceria 2-3x) e TRANSFER nao e despesa;
 * - saldo final: saldo liquido atual, desfazendo o que foi efetivado apos o mes e, se `showProvisioned`,
 *   somando o caixa pendente (inclui faturas pendentes) ate o fim do mes.
 */
export const computeMonthStats = (
  accounts: Account[],
  transactions: Transaction[],
  selectedDate: Date,
  showProvisioned: boolean
): MonthStats => {
  const liquidIds = new Set(accounts.filter(a => isLiquidAccount(a)).map(a => a.id));
  const isLiquid = (id: string) => liquidIds.has(id);
  const currentLiquidBalance = round2(accounts.filter(a => liquidIds.has(a.id)).reduce((s, a) => s + a.balance, 0));
  const { start, next } = monthRange(selectedDate);

  let realizedIncome = 0, realizedExpense = 0, pendingIncome = 0, pendingExpense = 0;
  let afterMonthRealized = 0;
  let pendingCash = 0;

  transactions.forEach(t => {
    const d = parseLocalDate(dayOf(t.date));
    if (d >= next) {
      afterMonthRealized += realizedLiquidDelta(t, isLiquid);
      return;
    }
    if (showProvisioned) pendingCash += pendingCashDelta(t, isLiquid);
    if (d < start || !countsAsFlow(t, isLiquid)) return;
    if (t.status === 'COMPLETED') {
      if (t.type === 'INCOME') realizedIncome += t.amount; else realizedExpense += t.amount;
    } else if (t.type === 'INCOME') pendingIncome += t.amount;
    else pendingExpense += t.amount;
  });

  const totalIncome = realizedIncome + (showProvisioned ? pendingIncome : 0);
  const totalExpense = realizedExpense + (showProvisioned ? pendingExpense : 0);
  return {
    currentLiquidBalance,
    realizedIncome: round2(realizedIncome),
    realizedExpense: round2(realizedExpense),
    pendingIncome: round2(pendingIncome),
    pendingExpense: round2(pendingExpense),
    totalIncome: round2(totalIncome),
    totalExpense: round2(totalExpense),
    finalBalance: round2(currentLiquidBalance - afterMonthRealized + pendingCash),
    balanceResult: round2(totalIncome - totalExpense)
  };
};
