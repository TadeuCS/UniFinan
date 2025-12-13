
import React from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '@shared/ui';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { BANK_PROVIDERS } from '@shared/config';
import { Account, CreditCard, Category } from '@shared/types';
import { useApp } from '@app/providers/AppProvider';

// --- ACCOUNTS WIDGET ---
export const AccountsWidget: React.FC<{ accounts: Account[] }> = ({ accounts }) => (
    <div className="h-full flex flex-col justify-center">
      <div className="flex justify-between items-end mb-3 px-1">
          <h3 className="font-bold text-slate-700 dark:text-white text-sm">Contas</h3>
          <Link to="/accounts" className="text-primary-600 text-xs font-bold hover:underline">Ver Todas</Link>
      </div>
      <div className="flex md:flex-col gap-3 overflow-x-auto md:overflow-visible no-scrollbar pb-2 md:pb-0 snap-x">
        {accounts.map((acc, index) => {
          const bankInfo = BANK_PROVIDERS.find(b => b.id === acc.bankProvider);
          return (
            <Link to={`/edit-account/${acc.id}`} key={acc.id} className="snap-start min-w-[150px] md:w-full p-4 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm dark:shadow-black/20 active:scale-95 transition-transform flex justify-between items-center group animate-slide-in-up" style={{ animationDelay: `${index * 100}ms` }}>
               <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-bold text-white shadow-sm group-hover:scale-110 transition-transform ${bankInfo?.color || 'bg-slate-400'}`}>
                     {bankInfo?.letter || '$'}
                  </div>
                  <div>
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-200 block truncate max-w-[80px]">{acc.name}</span>
                      <span className="text-[10px] text-slate-400 dark:text-slate-800 block">{acc.type === 'CHECKING' ? 'Corrente' : 'Outra'}</span>
                  </div>
               </div>
               <p className="font-bold text-slate-800 dark:text-white text-sm">R$ {acc.balance.toLocaleString('pt-BR', { compactDisplay: 'short', notation: 'compact' })}</p>
            </Link>
          );
        })}
      </div>
    </div>
);

// --- CREDIT CARDS WIDGET ---
export const CreditCardsWidget: React.FC<{ creditCards: CreditCard[] }> = ({ creditCards }) => {
    const { getCardStats } = useApp(); // Use Helper

    if (!creditCards || creditCards.length === 0) return null;
    return (
        <div className="h-full flex flex-col">
           <div className="flex justify-between items-end mb-3 px-1">
              <h3 className="font-bold text-slate-700 dark:text-white text-sm">Cartões</h3>
              <Link to="/add-card" className="text-primary-600 text-xs font-bold hover:bg-primary-50 px-2 py-1 rounded-lg transition-colors">
                  + Novo
              </Link>
           </div>
           <div className="flex md:grid md:grid-cols-2 gap-4 overflow-x-auto md:overflow-visible no-scrollbar pb-4 px-1 flex-1 snap-x">
              {creditCards.map((card, index) => {
                const stats = getCardStats(card.id);
                const percentage = (stats.openInvoiceAmount / card.limit) * 100;
                
                return (
                  <Link 
                    to={`/edit-card/${card.id}`} 
                    key={card.id} 
                    className={`snap-center min-w-[280px] md:min-w-0 h-[170px] md:h-auto rounded-3xl bg-gradient-to-br ${card.color} dark:brightness-75 p-5 text-white flex flex-col justify-between shadow-lg shadow-slate-200 dark:shadow-black/50 relative overflow-hidden transition-all hover:translate-y-[-2px] active:scale-95 animate-slide-in-up`}
                    style={{ animationDelay: `${index * 100}ms` }}
                  >
                     <div className="flex justify-between items-start relative z-10">
                        <div className="flex items-center gap-2">
                           <div className="p-1.5 bg-white/20 backdrop-blur-md rounded-lg">
                                <Icon name="credit_card" className="text-white" size={16} />
                           </div>
                           <p className="font-bold tracking-wide text-sm">{card.name}</p>
                        </div>
                        <Icon name="contactless" className="opacity-60" size={20} />
                     </div>
                     <div className="relative z-10">
                        <div className="flex justify-between items-end mb-1">
                            <p className="text-[10px] font-bold uppercase opacity-70 tracking-wider">Fatura Aberta</p>
                            <p className="text-[10px] opacity-70">Fecha {stats.nextClosingDate.getDate()}/{stats.nextClosingDate.getMonth() + 1}</p>
                        </div>
                        <p className="text-2xl font-bold tracking-tight">R$ {stats.openInvoiceAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                        <div className="w-full bg-black/20 h-1.5 rounded-full overflow-hidden mt-3">
                           <div className={`h-full rounded-full transition-all duration-1000 ${percentage > 90 ? 'bg-red-400' : 'bg-white/90'}`} style={{ width: `${Math.min(percentage, 100)}%` }}></div>
                        </div>
                     </div>
                     <div className="absolute -bottom-12 -right-12 w-48 h-48 bg-white/10 rounded-full blur-3xl mix-blend-overlay pointer-events-none"></div>
                  </Link>
                );
              })}
           </div>
        </div>
    );
};

// --- BUDGETS WIDGET ---
export const BudgetsWidget: React.FC<{ budgetsData: any[] }> = ({ budgetsData }) => {
    if (budgetsData.length === 0) return null;
    return (
          <div className="h-full bg-white dark:bg-slate-800 p-5 rounded-[2rem] shadow-sm dark:shadow-black/20 border border-slate-100 dark:border-slate-700 flex flex-col">
             <div className="flex justify-between items-center mb-4">
                 <h3 className="font-bold text-slate-700 dark:text-white text-sm">Metas do Mês</h3>
                 <Link to="/budgets" className="text-primary-600 text-xs font-bold hover:underline">Gerenciar</Link>
             </div>
             
             <div className="space-y-5 flex-1 overflow-y-auto no-scrollbar">
                {budgetsData.slice(0, 4).map(cat => {
                    let progressColor = 'bg-primary-500';
                    if (cat.percentage > 80) progressColor = 'bg-yellow-500';
                    if (cat.percentage >= 100) progressColor = 'bg-red-500';

                    return (
                        <div key={cat.id}>
                            <div className="flex justify-between items-center text-xs mb-1.5">
                                <div className="flex items-center gap-2">
                                    <div className={`w-2 h-2 rounded-full ${progressColor}`}></div>
                                    <span className="font-bold text-slate-700 dark:text-slate-200">{cat.name}</span>
                                </div>
                                <span className={`font-bold ${cat.percentage >= 100 ? 'text-red-500' : 'text-slate-800'}`}>
                                    {cat.percentage.toFixed(0)}%
                                </span>
                            </div>
                            <div className="w-full bg-slate-100 dark:bg-slate-700 h-2.5 rounded-full overflow-hidden shadow-inner">
                                <div 
                                    className={`h-full rounded-full transition-all duration-1000 ease-out ${progressColor}`} 
                                    style={{ width: `${Math.min(cat.percentage, 100)}%` }}
                                ></div>
                            </div>
                            <div className="flex justify-between mt-1 text-[10px] text-slate-400">
                                <span>R$ {cat.spent.toLocaleString('pt-BR', {notation: 'compact'})}</span>
                                <span>de {cat.limit.toLocaleString('pt-BR', {notation: 'compact'})}</span>
                            </div>
                        </div>
                    )
                })}
             </div>
          </div>
    );
};

// --- EXPENSES CHART WIDGET ---
const COLORS = ['#10b981', '#f59e0b', '#6366f1', '#ec4899', '#3b82f6'];

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 shadow-lg text-slate-800 dark:text-white text-xs font-bold">
        R$ {payload[0].value.toFixed(2)}
      </div>
    );
  }
  return null;
};

export const ExpensesChartWidget: React.FC<{ pieData: any[], selectedDate: Date }> = ({ pieData, selectedDate }) => (
    <div className="h-full bg-white dark:bg-slate-800 p-5 rounded-[2rem] shadow-sm dark:shadow-black/20 border border-slate-100 dark:border-slate-700 flex flex-col">
        <h3 className="font-bold text-slate-700 dark:text-white mb-4 text-sm">
            Despesas de {selectedDate.toLocaleDateString('pt-BR', { month: 'long' })}
        </h3>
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
             
             {/* Legend */}
             <div className="flex flex-wrap gap-x-4 gap-y-2 mt-2 justify-center">
                {pieData.slice(0, 4).map((entry, index) => (
                    <div key={index} className="flex items-center gap-1.5 text-[10px] text-slate-800 dark:text-slate-200">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }}></div>
                        <span className="truncate max-w-[80px] font-medium">{entry.name}</span>
                    </div>
                ))}
             </div>
          </div>
        ) : (
          <div className="h-32 flex-1 flex flex-col items-center justify-center text-slate-400 text-xs border-2 border-dashed border-slate-100 dark:border-slate-700 rounded-2xl">
             <Icon name="donut_small" className="opacity-20 mb-2" size={32} />
             Sem dados.
          </div>
        )}
    </div>
);

// --- GAMIFICATION WIDGET ---
export const GamificationWidget: React.FC<{ gamification: any }> = ({ gamification }) => (
    <Link to="/gamification" className="h-full flex flex-col justify-center bg-gradient-to-r from-amber-100 to-orange-100 dark:from-amber-900/30 dark:to-orange-900/30 p-5 rounded-[2rem] border border-amber-200 dark:border-amber-800 shadow-sm dark:shadow-black/20 active:scale-98 transition-transform group">
         <div className="flex justify-between items-center">
             <div className="flex items-center gap-4">
                 <div className="w-14 h-14 bg-white dark:bg-slate-800 rounded-full flex items-center justify-center text-amber-500 shadow-sm group-hover:scale-110 transition-transform">
                     <Icon name="workspace_premium" size={30} filled />
                 </div>
                 <div>
                     <h3 className="font-bold text-amber-900 dark:text-amber-100 text-lg">Nível {gamification.level}</h3>
                     <p className="text-xs text-amber-700 dark:text-amber-300 font-medium opacity-80">{gamification.totalPoints} pontos</p>
                 </div>
             </div>
             <div className="bg-white/50 dark:bg-black/20 p-2 rounded-full">
                <Icon name="chevron_right" className="text-amber-600 dark:text-amber-400" />
             </div>
         </div>
     </Link>
);
