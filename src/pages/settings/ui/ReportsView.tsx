import React, { useMemo, useState } from 'react';
import { useApp } from '@app/providers/AppProvider';
import { useMoney } from '@shared/hooks';
import { Select, SegmentedControl, EmptyState } from '@shared/ui';
import { dayOf, parseLocalDate } from '@shared/lib/date';
import { countsAsFlow, isLiquidAccount } from '@shared/lib/monthStats';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { PageHeader, CARD_CLASS } from './PageHeader';

// Cores do grafico (Recharts): excecao aos tokens
const COLORS = ['#047857', '#d97706', '#4f46e5', '#db2777', '#2563eb', '#dc2626', '#7c3aed'];
const MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const MONTHS_SHORT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

export const ReportsView: React.FC = () => {
  const { transactions, categories, accounts } = useApp();
  const { money } = useMoney();
  const now = new Date();
  const [mode, setMode] = useState<'MONTH' | 'YEAR'>('MONTH');
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth());
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());

  // B19: anos dinamicos (os dos lancamentos + atual + anterior)
  const years = useMemo(() => {
    const set = new Set<number>([now.getFullYear(), now.getFullYear() - 1]);
    transactions.forEach(t => set.add(Number(dayOf(t.date).slice(0, 4))));
    return Array.from(set).filter(Number.isFinite).sort((a, b) => b - a);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [transactions]);

  // Mesma regra dos totais do app: sem fatura/pagamento de fatura nem transferencia
  const periodData = useMemo(() => {
    const liquid = new Set(accounts.filter(a => isLiquidAccount(a)).map(a => a.id));
    const isLiquid = (id: string) => liquid.has(id);
    return transactions.filter(t => {
      if (t.status !== 'COMPLETED' || !countsAsFlow(t, isLiquid)) return false;
      const d = parseLocalDate(dayOf(t.date));
      return d.getFullYear() === selectedYear && (mode === 'YEAR' || d.getMonth() === selectedMonth);
    });
  }, [transactions, accounts, selectedMonth, selectedYear, mode]);

  const totals = useMemo(() => {
    let income = 0, expense = 0;
    periodData.forEach(t => { if (t.type === 'INCOME') income += t.amount; else if (t.type === 'EXPENSE') expense += t.amount; });
    return { income, expense, balance: income - expense };
  }, [periodData]);

  const chartData = useMemo(() => {
    const size = mode === 'MONTH' ? new Date(selectedYear, selectedMonth + 1, 0).getDate() : 12;
    const data = Array.from({ length: size }, (_, i) => ({ label: mode === 'MONTH' ? String(i + 1) : MONTHS_SHORT[i], income: 0, expense: 0 }));
    periodData.forEach(t => {
      const d = parseLocalDate(dayOf(t.date));
      const slot = data[mode === 'MONTH' ? d.getDate() - 1 : d.getMonth()];
      if (!slot) return;
      if (t.type === 'INCOME') slot.income += t.amount; else if (t.type === 'EXPENSE') slot.expense += t.amount;
    });
    return data;
  }, [periodData, mode, selectedMonth, selectedYear]);

  const categoryData = useMemo(() => {
    const map = new Map<string, number>();
    periodData.filter(t => t.type === 'EXPENSE').forEach(t => map.set(t.categoryId, (map.get(t.categoryId) || 0) + t.amount));
    return Array.from(map.entries())
      .map(([id, value]) => ({ name: categories.find(c => c.id === id)?.name || 'Outros', value }))
      .sort((a, b) => b.value - a.value);
  }, [periodData, categories]);

  const hasData = periodData.length > 0;

  return (
    <div className="pb-20 space-y-4 animate-fade-in">
      <PageHeader title="Relatórios" />

      <SegmentedControl
        fullWidth
        value={mode}
        onChange={setMode}
        options={[{ value: 'MONTH', label: 'Mês' }, { value: 'YEAR', label: 'Ano' }]}
      />

      <div className="grid grid-cols-2 gap-3">
        {mode === 'MONTH' && (
          <Select
            label="Mês"
            fullWidth
            value={String(selectedMonth)}
            onChange={e => setSelectedMonth(parseInt(e.target.value))}
            options={MONTHS.map((m, i) => ({ value: String(i), label: m }))}
          />
        )}
        <div className={mode === 'YEAR' ? 'col-span-2' : ''}>
          <Select
            label="Ano"
            fullWidth
            value={String(selectedYear)}
            onChange={e => setSelectedYear(parseInt(e.target.value))}
            options={years.map(y => ({ value: String(y), label: String(y) }))}
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className={`${CARD_CLASS} p-3`}>
          <p className="text-xs text-slate-600 dark:text-slate-400">Entradas</p>
          <p className="font-bold text-sm tabular-nums text-primary-800 dark:text-primary-400 break-words">{money(totals.income)}</p>
        </div>
        <div className={`${CARD_CLASS} p-3`}>
          <p className="text-xs text-slate-600 dark:text-slate-400">Saídas</p>
          <p className="font-bold text-sm tabular-nums text-slate-900 dark:text-slate-100 break-words">{money(totals.expense)}</p>
        </div>
        <div className={`${CARD_CLASS} p-3`}>
          <p className="text-xs text-slate-600 dark:text-slate-400">Resultado</p>
          <p className={`font-bold text-sm tabular-nums break-words ${totals.balance < 0 ? 'text-danger-700 dark:text-danger-400' : 'text-slate-900 dark:text-slate-100'}`}>{money(totals.balance)}</p>
        </div>
      </div>

      {!hasData ? (
        <div className={CARD_CLASS}>
          <EmptyState icon="bar_chart" title="Sem lançamentos efetivados neste período" description="Escolha outro período ou registre uma transação." />
        </div>
      ) : (
        <>
          <div className={`${CARD_CLASS} p-5`}>
            <h3 className="font-semibold text-slate-900 dark:text-slate-100 mb-1 text-base">{mode === 'MONTH' ? 'Fluxo diário' : 'Fluxo mensal'}</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mb-3 flex gap-3">
              <span className="flex items-center gap-1"><span className="size-2 rounded-full" style={{ backgroundColor: '#047857' }} />Entradas</span>
              <span className="flex items-center gap-1"><span className="size-2 rounded-full" style={{ backgroundColor: '#dc2626' }} />Saídas</span>
            </p>
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 0, right: 0, left: -15, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" strokeOpacity={0.5} />
                  <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} interval={mode === 'MONTH' ? 4 : 0} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} tickFormatter={(v: number) => `${(v / 1000).toFixed(0)}k`} />
                  <Tooltip contentStyle={{ borderRadius: '12px' }} formatter={(v: number) => money(v)} />
                  <Bar dataKey="income" name="Entradas" fill="#047857" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expense" name="Saídas" fill="#dc2626" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {categoryData.length > 0 && (
            <div className={`${CARD_CLASS} p-5`}>
              <h3 className="font-semibold text-slate-900 dark:text-slate-100 mb-4 text-base">Despesas por categoria</h3>
              <div className="flex flex-row items-center gap-2">
                <div className="h-40 w-1/2" aria-hidden="true">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={categoryData} innerRadius={40} outerRadius={60} paddingAngle={2} dataKey="value" stroke="none">
                        {categoryData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <ul className="w-1/2 space-y-2">
                  {categoryData.slice(0, 5).map((cat, i) => (
                    <li key={cat.name} className="flex justify-between items-center text-xs gap-2">
                      <span className="flex items-center gap-1.5 min-w-0">
                        <span className="size-2 rounded-full shrink-0" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                        <span className="truncate text-slate-900 dark:text-slate-100">{cat.name}</span>
                      </span>
                      <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">{totals.expense > 0 ? Math.round((cat.value / totals.expense) * 100) : 0}%</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
