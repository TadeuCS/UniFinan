import { useMemo } from 'react';
import { useApp } from '@app/providers/AppProvider';
import { dayOf, monthRange, parseLocalDate } from '@shared/lib/date';
import { computeMonthStats, countsAsFlow, isLiquidAccount } from '@shared/lib/monthStats';
import type { Transaction } from '@shared/types';

export const useFinancialStats = (selectedDate: Date, showProvisioned: boolean) => {
  const { accounts, transactions, categories } = useApp();

  const isCurrentMonth = selectedDate.getMonth() === new Date().getMonth() && selectedDate.getFullYear() === new Date().getFullYear();

  // Totais do mes (regras em shared/lib/monthStats: cartao sem dupla contagem, TRANSFER fora das despesas)
  const monthStats = useMemo(
    () => computeMonthStats(accounts, transactions, selectedDate, showProvisioned),
    [accounts, transactions, selectedDate, showProvisioned]
  );

  // Despesas do mes que entram em grafico/orcamento (mesma regra dos totais)
  const monthExpenses = useMemo(() => {
    const { start, next } = monthRange(selectedDate);
    const liquid = new Set(accounts.filter(a => isLiquidAccount(a)).map(a => a.id));
    const isLiquid = (id: string) => liquid.has(id);
    return transactions.filter((t: Transaction) => {
      if (t.type !== 'EXPENSE' || !countsAsFlow(t, isLiquid)) return false;
      const d = parseLocalDate(dayOf(t.date));
      return d >= start && d < next && (t.status === 'COMPLETED' || (showProvisioned && t.status === 'PENDING'));
    });
  }, [selectedDate, transactions, accounts, showProvisioned]);

  // Chart Data
  const pieData = useMemo(() => {
    const byCat = new Map<string, number>();
    monthExpenses.forEach(t => byCat.set(t.categoryId, (byCat.get(t.categoryId) || 0) + t.amount));
    return Array.from(byCat.entries())
      .map(([catId, value]) => ({ name: categories.find(c => c.id === catId)?.name || 'Outros', value }))
      .sort((a, b) => b.value - a.value);
  }, [monthExpenses, categories]);

  // Budget Data
  const budgetsData = useMemo(() => {
    const spendingMap = new Map<string, number>();
    monthExpenses.forEach(t => spendingMap.set(t.categoryId, (spendingMap.get(t.categoryId) || 0) + t.amount));

    return categories
        .filter(c => c.type === 'EXPENSE' && (c.budgetLimit || 0) > 0)
        .map(c => {
            const spent = spendingMap.get(c.id) || 0;
            const limit = c.budgetLimit || 0;
            return { ...c, spent, limit, percentage: (spent / limit) * 100 };
        })
        .sort((a, b) => b.percentage - a.percentage);
  }, [monthExpenses, categories]);

  return { monthStats, pieData, budgetsData, isCurrentMonth };
};
