import React from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '@shared/ui';
import { useMoney } from '@shared/hooks/useMoney';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { BANK_PROVIDERS } from '@shared/config';
import { Account, CreditCard } from '@shared/types';
import { useApp } from '@app/providers/AppProvider';

const linkClass = 'text-sm font-semibold text-primary-700 dark:text-primary-400 hover:underline min-h-11 inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 rounded-lg';

// --- ACCOUNTS WIDGET ---
export const AccountsWidget: React.FC<{ accounts: Account[] }> = ({ accounts }) => {
    const { money } = useMoney();
    return (
    <section aria-label="Contas" className="h-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-card py-2">
      <div className="flex items-center justify-between px-4 py-1">
          <h2 className="text-base font-semibold">Contas</h2>
          <Link to="/accounts" className={linkClass}>Ver todas</Link>
      </div>
      {accounts.length === 0 ? (
        <div className="px-4 pb-3 flex flex-col items-start">
          <p className="text-sm text-slate-600 dark:text-slate-400">Nenhuma conta cadastrada ainda.</p>
          <Link to="/new-account" className={linkClass}>Adicionar conta</Link>
        </div>
      ) : accounts.map(acc => {
          const bankInfo = BANK_PROVIDERS.find(b => b.id === acc.bankProvider);
          return (
            <Link to={`/edit-account/${acc.id}`} key={acc.id} className="flex items-center gap-3 px-4 py-2.5 min-h-11 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-inset">
               <div aria-hidden="true" className={`size-10 rounded-xl flex items-center justify-center text-sm font-bold text-white ${bankInfo?.color || 'bg-slate-600'}`}>
                  {bankInfo?.letter || '$'}
               </div>
               <div className="flex-1 min-w-0 flex flex-col">
                  <span className="text-sm font-medium truncate">{acc.name}</span>
                  <span className="text-xs text-slate-600 dark:text-slate-400">{acc.type === 'CHECKING' ? 'Conta corrente' : 'Outra conta'}</span>
               </div>
               <span className={`text-sm font-semibold tabular-nums ${acc.balance < 0 ? 'text-danger-700 dark:text-danger-400' : ''}`}>{money(acc.balance)}</span>
            </Link>
          );
      })}
    </section>
    );
};

// --- CREDIT CARDS WIDGET ---
export const CreditCardsWidget: React.FC<{ creditCards: CreditCard[] }> = ({ creditCards }) => {
    const { getCardStats } = useApp();
    const { money } = useMoney();
    const hasCards = !!creditCards && creditCards.length > 0;

    return (
        <section aria-label="Cartões" className="h-full flex flex-col">
           <div className="flex items-center justify-between mb-1 px-1">
              <h2 className="text-base font-semibold">Cartões</h2>
              <Link to="/new-credit-card" className={linkClass}>+ Novo cartão</Link>
           </div>
           {!hasCards && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-card p-4 flex flex-col items-start">
                 <p className="text-sm text-slate-600 dark:text-slate-400">Nenhum cartão cadastrado ainda.</p>
                 <Link to="/new-credit-card" className={linkClass}>Adicionar cartão</Link>
              </div>
           )}
           {hasCards && (
           <div className="flex md:grid md:grid-cols-2 gap-4 overflow-x-auto md:overflow-visible no-scrollbar pb-2 px-1 flex-1 snap-x">
              {creditCards.map((card) => {
                const stats = getCardStats(card.id);
                const percentage = card.limit > 0 ? (stats.openInvoiceAmount / card.limit) * 100 : 0;

                return (
                  <Link
                    to={`/edit-credit-card/${card.id}`}
                    key={card.id}
                    aria-label={`Editar cartão ${card.name}`}
                    className={`snap-center min-w-[280px] md:min-w-0 h-[170px] md:h-auto rounded-card bg-gradient-to-br ${card.color} dark:brightness-75 p-5 text-white flex flex-col justify-between transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2`}
                  >
                     <div className="flex items-center gap-2">
                        <div className="p-1.5 bg-white/20 rounded-lg">
                             <Icon name="credit_card" className="text-white" size={16} />
                        </div>
                        <p className="font-semibold text-sm">{card.name}</p>
                     </div>
                     <div>
                        <div className="flex justify-between items-end mb-1">
                            <p className="text-xs font-semibold">Fatura aberta</p>
                            <p className="text-xs">Fecha {stats.nextClosingDate.getDate()}/{stats.nextClosingDate.getMonth() + 1}</p>
                        </div>
                        <p className="text-2xl font-bold tracking-tight tabular-nums">{money(stats.openInvoiceAmount)}</p>
                        <div className="w-full bg-black/20 h-1.5 rounded-full overflow-hidden mt-3">
                           <div className={`h-full rounded-full ${percentage > 90 ? 'bg-danger-400' : 'bg-white/90'}`} style={{ width: `${Math.min(percentage, 100)}%` }}></div>
                        </div>
                     </div>
                  </Link>
                );
              })}
           </div>
           )}
        </section>
    );
};

// --- BUDGETS WIDGET ---
export const BudgetsWidget: React.FC<{ budgetsData: any[] }> = ({ budgetsData }) => {
    const { money } = useMoney();
    return (
          <section aria-label="Orçamentos" className="h-full bg-white dark:bg-slate-900 p-4 rounded-card border border-slate-200 dark:border-slate-800 flex flex-col gap-3">
             <div className="flex justify-between items-center">
                 <h2 className="text-base font-semibold">Orçamentos</h2>
                 <Link to="/budgets" className={linkClass}>{budgetsData.length === 0 ? 'Definir' : 'Ajustar'}</Link>
             </div>
             {budgetsData.length === 0 && (
                <p className="text-sm text-slate-600 dark:text-slate-400">Defina um limite mensal por categoria para acompanhar seus gastos aqui.</p>
             )}
             <div className="space-y-4 flex-1">
                {budgetsData.slice(0, 4).map(cat => {
                    let progressColor = 'bg-primary-600';
                    if (cat.percentage >= 90) progressColor = 'bg-warning-500';
                    if (cat.percentage >= 100) progressColor = 'bg-danger-600';

                    return (
                        <div key={cat.id}>
                            <div className="flex justify-between items-center text-sm mb-1.5 gap-2">
                                <span className="font-medium truncate">{cat.name}</span>
                                <span className={`tabular-nums shrink-0 ${cat.percentage >= 100 ? 'text-danger-700 dark:text-danger-400 font-semibold' : 'text-slate-600 dark:text-slate-400'}`}>
                                    {money(cat.spent, { cents: false })} de {money(cat.limit, { cents: false })} · {cat.percentage.toFixed(0)}%
                                </span>
                            </div>
                            <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden" role="progressbar" aria-label={`Uso do orçamento de ${cat.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(Math.round(cat.percentage), 100)}>
                                <div
                                    className={`h-full rounded-full transition-all duration-700 ease-out ${progressColor}`}
                                    style={{ width: `${Math.min(cat.percentage, 100)}%` }}
                                ></div>
                            </div>
                        </div>
                    );
                })}
             </div>
          </section>
    );
};

// --- EXPENSES CHART WIDGET --- (cores do grafico Recharts: excecao dos tokens)
const COLORS = ['#10b981', '#f59e0b', '#6366f1', '#ec4899', '#3b82f6'];

const CustomTooltip = ({ active, payload }: any) => {
  const { money } = useMoney();
  if (active && payload && payload.length) {
    return (
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 shadow-lg text-slate-900 dark:text-slate-100 text-xs font-semibold tabular-nums">
        {money(payload[0].value)}
      </div>
    );
  }
  return null;
};

export const ExpensesChartWidget: React.FC<{ pieData: any[], selectedDate: Date }> = ({ pieData, selectedDate }) => (
    <section aria-label="Despesas por categoria" className="h-full bg-white dark:bg-slate-900 p-4 rounded-card border border-slate-200 dark:border-slate-800 flex flex-col">
        <h2 className="text-base font-semibold mb-4">
            Despesas de {selectedDate.toLocaleDateString('pt-BR', { month: 'long' })}
        </h2>
        {pieData.length > 0 ? (
          <div className="flex-1 flex flex-col justify-center">
             <div className="h-40 w-full">
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie
                        data={pieData}
                        innerRadius={50}
                        outerRadius={70}
                        paddingAngle={4}
                        dataKey="value"
                        stroke="none"
                        >
                        {pieData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} className="outline-none" />
                        ))}
                        </Pie>
                        <Tooltip content={<CustomTooltip />} />
                    </PieChart>
                </ResponsiveContainer>
             </div>

             <div className="flex flex-wrap gap-x-4 gap-y-2 mt-2 justify-center">
                {pieData.slice(0, 4).map((entry, index) => (
                    <div key={index} className="flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }}></div>
                        <span className="truncate max-w-[100px] font-medium">{entry.name}</span>
                    </div>
                ))}
             </div>
          </div>
        ) : (
          <div className="h-32 flex-1 flex flex-col items-center justify-center gap-1 text-slate-600 dark:text-slate-400 text-sm border border-dashed border-slate-300 dark:border-slate-700 rounded-xl">
             <Icon name="donut_small" className="opacity-60" size={32} />
             Sem despesas neste mês.
          </div>
        )}
    </section>
);

// --- GAMIFICATION WIDGET ---
export const GamificationWidget: React.FC<{ gamification: any }> = ({ gamification }) => (
    <Link to="/gamification" className="h-full flex items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 rounded-card border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
         <div className="flex items-center gap-4">
             <div aria-hidden="true" className="size-12 bg-accent-50 dark:bg-accent-500/15 rounded-full flex items-center justify-center text-accent-600 dark:text-accent-400">
                 <Icon name="workspace_premium" size={26} filled />
             </div>
             <div>
                 <h2 className="text-base font-semibold">Nível {gamification.level}</h2>
                 <p className="text-sm text-slate-600 dark:text-slate-400 tabular-nums">{Number(gamification.totalPoints).toLocaleString('pt-BR')} pontos</p>
             </div>
         </div>
         <Icon name="chevron_right" className="text-slate-600 dark:text-slate-400" />
     </Link>
);
