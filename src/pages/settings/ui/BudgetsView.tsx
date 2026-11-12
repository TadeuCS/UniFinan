import React, { useMemo, useState } from 'react';
import { useApp } from '@app/providers/AppProvider';
import { useMoney, useFinancialStats } from '@shared/hooks';
import { Icon, IconButton, DateNavigator } from '@shared/ui';
import { Category } from '@shared/types';
import { DEFAULT_CATEGORIES } from '@shared/config/constants';
import { PageHeader, CARD_CLASS } from './PageHeader';

export const BudgetsView: React.FC = () => {
  const { categories, updateCategory, isDemoMode } = useApp();
  // No modo real as categorias padrao existem so em memoria: o limite nao seria gravado
  const isBuiltIn = (id: string) => !isDemoMode && DEFAULT_CATEGORIES.some(d => d.id === id);
  const { money } = useMoney();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const { budgetsData, pieData } = useFinancialStats(selectedDate, false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [tempLimit, setTempLimit] = useState('');

  const spentByName = useMemo(() => new Map(pieData.map(p => [p.name, p.value])), [pieData]);
  const withoutLimit = categories.filter(c => c.type === 'EXPENSE' && !(c.budgetLimit && c.budgetLimit > 0));

  const totalSpent = budgetsData.reduce((s, b) => s + b.spent, 0);
  const totalLimit = budgetsData.reduce((s, b) => s + b.limit, 0);
  const overCount = budgetsData.filter(b => b.spent > b.limit).length;

  const startEdit = (cat: Category) => { setEditingId(cat.id); setTempLimit(cat.budgetLimit ? String(cat.budgetLimit) : ''); };
  const save = (cat: Category) => {
    const value = parseFloat(tempLimit.replace(',', '.'));
    updateCategory({ ...cat, budgetLimit: Number.isFinite(value) && value > 0 ? value : 0 });
    setEditingId(null);
  };

  const editor = (cat: Category) => (
    <div className="flex items-center gap-2 mt-3">
      <label htmlFor={`limit-${cat.id}`} className="sr-only">Limite mensal de {cat.name}</label>
      <input
        id={`limit-${cat.id}`}
        type="number"
        inputMode="decimal"
        min="0"
        step="0.01"
        value={tempLimit}
        onChange={e => setTempLimit(e.target.value)}
        placeholder="Limite mensal (R$)"
        autoFocus
        className="flex-1 min-h-12 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-4 text-base text-slate-900 dark:text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
      />
      <IconButton icon="check" variant="primary" label={`Salvar limite de ${cat.name}`} onClick={() => save(cat)} />
      <IconButton icon="close" variant="ghost" label="Cancelar edição" onClick={() => setEditingId(null)} />
    </div>
  );

  return (
    <div className="pb-20 space-y-4 animate-fade-in">
      <PageHeader title="Orçamentos" />
      <DateNavigator date={selectedDate} onChange={setSelectedDate} format="month-year" />

      {budgetsData.length > 0 && (
        <div className={`${CARD_CLASS} p-5`}>
          <p className="text-sm text-slate-600 dark:text-slate-400">Gasto nas categorias com limite</p>
          <p className="text-3xl font-bold tabular-nums text-slate-900 dark:text-slate-100 mt-1">{money(totalSpent)}</p>
          <p className="text-sm text-slate-600 dark:text-slate-400 tabular-nums">de {money(totalLimit)}</p>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 tabular-nums">
            {totalLimit >= totalSpent ? `Restam ${money(totalLimit - totalSpent)}` : `Passou ${money(totalSpent - totalLimit)}`}
            {overCount > 0 && ` · ${overCount} ${overCount === 1 ? 'categoria estourada' : 'categorias estouradas'}`}
          </p>
        </div>
      )}

      <section aria-labelledby="com-limite">
        <h3 id="com-limite" className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-2">Com limite</h3>
        {budgetsData.length === 0 ? (
          <div className={`${CARD_CLASS} p-5 text-sm text-slate-600 dark:text-slate-400`}>
            Nenhuma categoria tem limite ainda. Defina um limite em uma categoria abaixo.
          </div>
        ) : (
          <div className="space-y-3">
            {budgetsData.map(b => {
              const pct = Math.round(b.percentage);
              const over = b.spent > b.limit;
              const warn = !over && pct >= 90;
              const note = over ? `Estourou em ${money(b.spent - b.limit)}` : warn ? `${pct}% usado · restam ${money(b.limit - b.spent)}` : `Restam ${money(b.limit - b.spent)}`;
              const barColor = over ? 'bg-danger-600' : warn ? 'bg-warning-600' : 'bg-primary-700';
              const noteColor = over ? 'text-danger-700 dark:text-danger-400' : warn ? 'text-warning-800 dark:text-warning-300' : 'text-slate-600 dark:text-slate-400';
              const cat = categories.find(c => c.id === b.id)!;
              return (
                <div key={b.id} className={`${CARD_CLASS} p-4`}>
                  <div className="flex items-center gap-3">
                    <div className={`size-11 rounded-xl flex items-center justify-center shrink-0 ${b.color}`}><Icon name={b.icon} size={20} /></div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">{b.name}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">{money(b.spent)} gasto · Limite {money(b.limit)}</p>
                    </div>
                    {editingId !== b.id && !isBuiltIn(b.id) && <IconButton icon="edit" variant="ghost" label={`Editar limite de ${b.name}`} onClick={() => startEdit(cat)} />}
                  </div>
                  <div
                    className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 mt-3 overflow-hidden"
                    role="progressbar" aria-valuenow={Math.min(100, pct)} aria-valuemin={0} aria-valuemax={100}
                    aria-label={`${b.name}: ${pct}% do limite`}
                  >
                    <div className={`h-full rounded-full ${barColor}`} style={{ width: `${Math.min(100, pct)}%` }} />
                  </div>
                  <p className={`text-xs mt-2 flex items-center gap-1 tabular-nums ${noteColor} ${over || warn ? 'font-semibold' : ''}`}>
                    <Icon name={over ? 'error' : warn ? 'warning' : 'check_circle'} size={14} />
                    {note}
                  </p>
                  {editingId === b.id && editor(cat)}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {withoutLimit.length > 0 && (
        <section aria-labelledby="sem-limite">
          <h3 id="sem-limite" className="text-base font-semibold text-slate-900 dark:text-slate-100">Sem limite</h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 mb-2">Gastos do mês, sem teto definido.</p>
          <ul className={`${CARD_CLASS} divide-y divide-slate-200 dark:divide-slate-800`}>
            {withoutLimit.map(cat => (
              <li key={cat.id} className="p-3">
                <div className="flex items-center gap-3">
                  <div className={`size-11 rounded-xl flex items-center justify-center shrink-0 ${cat.color}`}><Icon name={cat.icon} size={20} /></div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-slate-900 dark:text-slate-100 truncate">{cat.name}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">{money(spentByName.get(cat.name) || 0)} gastos</p>
                  </div>
                  {editingId !== cat.id && isBuiltIn(cat.id) && (
                    <span className="text-xs text-slate-600 dark:text-slate-400">Categoria padrão</span>
                  )}
                  {editingId !== cat.id && !isBuiltIn(cat.id) && (
                    <button
                      onClick={() => startEdit(cat)}
                      aria-label={`Definir limite de ${cat.name}`}
                      className="min-h-11 px-3 rounded-xl text-sm font-semibold text-primary-800 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-500/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                    >
                      Definir limite
                    </button>
                  )}
                </div>
                {editingId === cat.id && editor(cat)}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};
