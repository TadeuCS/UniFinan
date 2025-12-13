
import { useMemo } from 'react';
import { useApp } from '@app/providers/AppProvider';

export const useFinancialStats = (selectedDate: Date, showProvisioned: boolean) => {
  const { accounts, transactions, categories } = useApp();

  const isCurrentMonth = selectedDate.getMonth() === new Date().getMonth() && selectedDate.getFullYear() === new Date().getFullYear();

  // 1. Current Liquid Balance (Source of Truth)
  const currentLiquidBalance = useMemo(() => {
      return accounts
        .filter(a => a.type === 'CHECKING' || a.type === 'CASH')
        .reduce((acc, curr) => acc + curr.balance, 0);
  }, [accounts]);

  // 2. Month Statistics
  const monthStats = useMemo(() => {
    const startOfMonth = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
    const endOfMonth = new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 0);
    
    const isLiquid = (accountId: string) => {
        const acc = accounts.find(a => a.id === accountId);
        return acc && (acc.type === 'CHECKING' || acc.type === 'CASH');
    };

    let realizedIncome = 0;
    let realizedExpense = 0;
    let pendingIncome = 0;
    let pendingExpense = 0;

    const monthTransactions = transactions.filter(t => {
        const tDate = new Date(t.date);
        return tDate >= startOfMonth && tDate <= endOfMonth && isLiquid(t.accountId);
    });

    monthTransactions.forEach(t => {
        const val = t.amount;
        if (t.status === 'COMPLETED') {
            if (t.type === 'INCOME') realizedIncome += val;
            else realizedExpense += val;
        } else if (t.status === 'PENDING') {
            if (t.type === 'INCOME') pendingIncome += val;
            else pendingExpense += val;
        }
    });

    const totalIncome = realizedIncome + (showProvisioned ? pendingIncome : 0);
    const totArthurpense = realizedExpense + (showProvisioned ? pendingExpense : 0);
    const balanceResult = totalIncome - totArthurpense;

    let finalBalance = 0;
    
    if (isCurrentMonth) {
        finalBalance = currentLiquidBalance + pendingIncome - pendingExpense;
        if (!showProvisioned) {
            finalBalance = currentLiquidBalance;
        }
    } else {
        // Approximate historic view
        let historicalAccumulator = 0;
        transactions.forEach(t => {
            const tDate = new Date(t.date);
            if (!isLiquid(t.accountId)) return;
            if (tDate < startOfMonth && t.status === 'COMPLETED') {
                historicalAccumulator += (t.type === 'INCOME' ? t.amount : -t.amount);
            }
        });
        finalBalance = historicalAccumulator + totalIncome - totArthurpense;
    }

    return {
        currentLiquidBalance,
        realizedIncome,
        realizedExpense,
        pendingIncome,
        pendingExpense,
        totalIncome,
        totArthurpense,
        finalBalance,
        balanceResult
    };
  }, [selectedDate, transactions, accounts, showProvisioned, currentLiquidBalance, isCurrentMonth]);

  // 3. Chart Data
  const pieData = useMemo(() => {
    const startOfMonth = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
    const endOfMonth = new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 0);

    const relevantTx = transactions.filter(t => {
        const d = new Date(t.date);
        return t.type === 'EXPENSE' && 
               d >= startOfMonth && d <= endOfMonth &&
               (t.status === 'COMPLETED' || (showProvisioned && t.status === 'PENDING'));
    });

    const byCat = relevantTx.reduce((acc, curr) => {
        const existing = acc.find(x => x.catId === curr.categoryId);
        if (existing) existing.value += curr.amount;
        else acc.push({ catId: curr.categoryId, value: curr.amount });
        return acc;
    }, [] as { catId: string, value: number }[]);

    return byCat.map(item => ({
        name: categories.find(c => c.id === item.catId)?.name || 'Outros',
        value: item.value
    })).sort((a,b) => b.value - a.value);
  }, [selectedDate, transactions, showProvisioned, categories]);

  // 4. Budget Data
  const budgetsData = useMemo(() => {
    const startOfMonth = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
    const endOfMonth = new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 0);

    const spendingMap = new Map<string, number>();
    transactions.forEach(t => {
        const tDate = new Date(t.date);
        if (
            t.type === 'EXPENSE' &&
            tDate >= startOfMonth &&
            tDate <= endOfMonth &&
            (t.status === 'COMPLETED' || (showProvisioned && t.status === 'PENDING'))
        ) {
            const current = spendingMap.get(t.categoryId) || 0;
            spendingMap.set(t.categoryId, current + t.amount);
        }
    });

    return categories
        .filter(c => c.type === 'EXPENSE' && (c.budgetLimit || 0) > 0)
        .map(c => {
            const spent = spendingMap.get(c.id) || 0;
            const limit = c.budgetLimit || 0;
            return {
                ...c,
                spent,
                limit,
                percentage: (spent / limit) * 100
            };
        })
        .sort((a, b) => b.percentage - a.percentage); 
  }, [selectedDate, transactions, categories, showProvisioned]);

  return { monthStats, pieData, budgetsData, isCurrentMonth };
};
