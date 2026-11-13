import React from 'react';
import { Icon } from '@shared/ui';
import { useMoney } from '@shared/hooks/useMoney';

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
    const { money } = useMoney();
    const segment = (active: boolean) =>
        `min-h-11 px-3 rounded-full text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${active
            ? 'bg-white text-slate-900 font-semibold shadow-sm dark:bg-slate-700 dark:text-slate-100'
            : 'text-slate-600 font-medium dark:text-slate-400'}`;

    return (
        <section aria-label="Saldo do mês" className="h-full bg-white dark:bg-slate-900 p-5 rounded-card border border-slate-200 dark:border-slate-800 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
                    {showProvisioned ? 'Saldo previsto no fim do mês' : 'Saldo realizado'}
                </span>
                <div role="group" aria-label="Tipo de saldo" className="flex bg-slate-100 dark:bg-slate-800 rounded-full p-0.5 shrink-0">
                    <button type="button" aria-pressed={showProvisioned} onClick={() => !showProvisioned && onToggleProvisioned()} className={segment(showProvisioned)}>Previsto</button>
                    <button type="button" aria-pressed={!showProvisioned} onClick={() => showProvisioned && onToggleProvisioned()} className={segment(!showProvisioned)}>Realizado</button>
                </div>
            </div>

            <div className="flex flex-col gap-1">
                <span className={`text-4xl font-bold tracking-tight tabular-nums ${stats.finalBalance < 0 ? 'text-danger-700 dark:text-danger-400' : 'text-slate-900 dark:text-slate-100'}`}>
                    {money(stats.finalBalance)}
                </span>
                {showProvisioned && isCurrentMonth && (
                    <span className="text-sm text-slate-600 dark:text-slate-400">
                        Disponível hoje: <strong className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">{money(stats.currentLiquidBalance)}</strong>
                        <span className="block text-xs text-slate-600 dark:text-slate-400">Não inclui poupança nem investimentos</span>
                    </span>
                )}
            </div>

            <div className="grid grid-cols-2 gap-3">
                <div className="bg-primary-50 dark:bg-primary-500/15 rounded-xl p-3 flex flex-col gap-1">
                    <span className="flex items-center gap-1 text-xs font-semibold text-primary-800 dark:text-primary-400">
                        <Icon name="south_west" size={18} />Entradas
                    </span>
                    <span className="text-lg font-bold tabular-nums text-primary-800 dark:text-primary-300">{money(stats.totalIncome)}</span>
                    {showProvisioned && stats.pendingIncome > 0 && (
                        <span className="text-xs tabular-nums text-primary-800 dark:text-primary-400">+ {money(stats.pendingIncome, { cents: false })} a receber</span>
                    )}
                </div>
                <div className="bg-danger-50 dark:bg-danger-500/15 rounded-xl p-3 flex flex-col gap-1">
                    <span className="flex items-center gap-1 text-xs font-semibold text-danger-700 dark:text-danger-400">
                        <Icon name="north_east" size={18} />Saídas
                    </span>
                    <span className="text-lg font-bold tabular-nums text-danger-700 dark:text-danger-300">{money(stats.totalExpense)}</span>
                    {showProvisioned && stats.pendingExpense > 0 && (
                        <span className="text-xs tabular-nums text-danger-700 dark:text-danger-400">+ {money(stats.pendingExpense, { cents: false })} a pagar</span>
                    )}
                </div>
            </div>

            <div className="flex items-center justify-between border-t border-slate-200 dark:border-slate-800 pt-3">
                <span className="text-sm text-slate-600 dark:text-slate-400">Resultado do mês</span>
                <span className={`text-sm font-bold tabular-nums ${stats.balanceResult >= 0 ? 'text-primary-700 dark:text-primary-400' : 'text-danger-700 dark:text-danger-400'}`}>
                    {money(stats.balanceResult, { signed: true })}
                </span>
            </div>
        </section>
    );
};
