
import React from 'react';
import { Icon } from '@shared/ui';

interface BalanceStats {
    finalBalance: number;
    currentLiquidBalance: number;
    totalIncome: number;
    pendingIncome: number;
    totalExpense: number;
    pendingExpense: number;
    balanceResult: number;
}

interface BalanceCardProps {
    stats: BalanceStats;
    showProvisioned: boolean;
    onToggleProvisioned: () => void;
    isCurrentMonth: boolean;
}

export const BalanceCard: React.FC<BalanceCardProps> = ({ stats, showProvisioned, onToggleProvisioned, isCurrentMonth }) => {
    return (
        <div className="h-full bg-white dark:bg-gradient-to-br dark:from-slate-800 dark:to-slate-900 p-6 rounded-[2rem] shadow-xl shadow-slate-200/50 dark:shadow-black/40 border border-slate-100 dark:border-slate-700 relative overflow-hidden transition-all duration-300 group">
            {/* Top Row */}
            <div className="flex justify-between items-start relative z-10">
                <div className="flex flex-col gap-1">
                    <button 
                        onClick={onToggleProvisioned}
                        className="flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-slate-800 dark:text-slate-800 dark:hover:text-slate-300 transition-colors uppercase tracking-wider"
                    >
                        {showProvisioned ? 'Saldo Projetado' : 'Saldo Atual'}
                        <Icon name={showProvisioned ? "visibility" : "visibility_off"} size={14} />
                    </button>
                    <h2 className={`text-4xl font-bold tracking-tight mt-1 ${stats.finalBalance < 0 ? 'text-red-500 dark:text-red-400' : 'text-slate-800 dark:text-white'}`}>
                        <span className="text-xl align-top opacity-60 mr-1">R$</span>
                        {stats.finalBalance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </h2>
                </div>
            </div>

            {/* Current Real Balance Sub-stat */}
            {showProvisioned && isCurrentMonth && (
                <div className="relative z-10 mt-2 flex items-center gap-2">
                    <div className="h-1.5 w-1.5 rounded-full bg-slate-300 dark:bg-slate-600"></div>
                    <p className="text-xs text-slate-800 dark:text-slate-200">
                        Disponível hoje: <span className="font-bold text-slate-700 dark:text-slate-200">R$ {stats.currentLiquidBalance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                    </p>
                </div>
            )}

            {/* Income/Expense Flow */}
            <div className="grid grid-cols-2 gap-4 mt-8 pt-6 border-t border-slate-100 dark:border-white/5 relative z-10">
                <div className="group/income">
                    <div className="flex items-center gap-2 mb-1.5">
                        <div className="w-8 h-8 rounded-full bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center text-emerald-500 group-hover/income:scale-110 transition-transform">
                            <Icon name="arrow_downward" size={16} />
                        </div>
                        <p className="text-xs font-bold text-slate-400 dark:text-slate-800 uppercase">Entradas</p>
                    </div>
                    <p className="font-bold text-lg text-slate-700 dark:text-emerald-100 pl-1">
                        {stats.totalIncome.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </p>
                    {showProvisioned && stats.pendingIncome > 0 && (
                        <p className="text-[10px] text-emerald-600/70 dark:text-emerald-400/50 pl-1 font-medium">
                            (+{stats.pendingIncome.toLocaleString('pt-BR', { maximumFractionDigits: 0 })} pendente)
                        </p>
                    )}
                </div>
                
                <div className="group/expense text-right">
                    <div className="flex items-center gap-2 mb-1.5 justify-end">
                        <p className="text-xs font-bold text-slate-400 dark:text-slate-800 uppercase">Saídas</p>
                        <div className="w-8 h-8 rounded-full bg-red-50 dark:bg-red-900/20 flex items-center justify-center text-red-500 group-hover/expense:scale-110 transition-transform">
                            <Icon name="arrow_upward" size={16} />
                        </div>
                    </div>
                    <p className="font-bold text-lg text-slate-700 dark:text-red-100 pr-1">
                        {stats.totalExpense.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </p>
                    {showProvisioned && stats.pendingExpense > 0 && (
                        <p className="text-[10px] text-red-600/70 dark:text-red-400/50 pr-1 font-medium">
                            (+{stats.pendingExpense.toLocaleString('pt-BR', { maximumFractionDigits: 0 })} pendente)
                        </p>
                    )}
                </div>
            </div>

            {/* Month Result Badge */}
            <div className={`mt-6 py-2.5 px-4 rounded-xl flex items-center justify-between text-xs font-bold border transition-colors ${
                stats.balanceResult >= 0 
                ? 'bg-emerald-50/50 border-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:border-emerald-500/20 dark:text-emerald-300' 
                : 'bg-red-50/50 border-red-100 text-red-700 dark:bg-red-500/10 dark:border-red-500/20 dark:text-red-300'
            }`}>
                <span className="flex items-center gap-2">
                    <Icon name={stats.balanceResult >= 0 ? "trending_up" : "trending_down"} size={16} />
                    Resultado
                </span>
                <span>{stats.balanceResult >= 0 ? '+' : ''} R$ {stats.balanceResult.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
            </div>

            {/* Decorative Background Blobs */}
            <div className="hidden dark:block absolute -top-24 -right-24 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none group-hover:bg-emerald-500/20 transition-colors duration-700"></div>
            <div className="hidden dark:block absolute -bottom-24 -left-24 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none group-hover:bg-indigo-500/20 transition-colors duration-700"></div>
        </div>
    );
};
