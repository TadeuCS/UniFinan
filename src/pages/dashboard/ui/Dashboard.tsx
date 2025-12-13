
import React, { useState } from 'react';
import { useApp } from '@app/providers/AppProvider';
import { Icon, DateNavigator } from '@shared/ui';
import { useFinancialStats } from '@shared/hooks';
import { BalanceCard } from '@widgets/balance-card/ui/BalanceCard';
import { QuickActions } from '@widgets/quick-actions/ui/QuickActions';
import { Button } from '@shared/ui';
import { Modal } from '@shared/ui';
import { useTranslation } from 'react-i18next';
import { DashboardCardType } from '@shared/types';
import { 
    AccountsWidget, 
    CreditCardsWidget, 
    BudgetsWidget, 
    ExpensesChartWidget, 
    GamificationWidget 
} from '@widgets/DashboardWidgets';

export const Dashboard: React.FC = () => {
  const { accounts, creditCards, gamification, settings, updateDashboardLayout } = useApp();
  const { t } = useTranslation();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showProvisioned, setShowProvisioned] = useState(true);

  // Customization State
  const [isCustomizeOpen, setIsCustomizeOpen] = useState(false);
  const [draggedItemIndex, setDraggedItemIndex] = useState<number | null>(null);

  // Hook handles all math logic
  const { monthStats, pieData, budgetsData, isCurrentMonth } = useFinancialStats(selectedDate, showProvisioned);

  // Layout Config
  const layout = settings.dashboardLayout || ['BALANCE', 'ACCOUNTS', 'CREDIT_CARDS', 'BUDGETS', 'EXPENSES_CHART', 'GAMIFICATION'];

  const CARD_NAMES: Record<DashboardCardType, string> = {
      BALANCE: t('common.balance'),
      ACCOUNTS: t('sidebar.accounts'),
      CREDIT_CARDS: t('sidebar.cards'),
      BUDGETS: t('sidebar.budgets'),
      EXPENSES_CHART: t('sidebar.extract'),
      GAMIFICATION: t('sidebar.gamification')
  };

  // --- Layout Reordering Logic ---
  const moveItem = (index: number, direction: 'UP' | 'DOWN') => {
      const newLayout = [...layout];
      if (direction === 'UP' && index > 0) {
          [newLayout[index], newLayout[index - 1]] = [newLayout[index - 1], newLayout[index]];
      } else if (direction === 'DOWN' && index < newLayout.length - 1) {
          [newLayout[index], newLayout[index + 1]] = [newLayout[index + 1], newLayout[index]];
      }
      updateDashboardLayout(newLayout);
  };

  const handleDragStart = (index: number) => setDraggedItemIndex(index);
  const handleDragOver = (e: React.DragEvent) => e.preventDefault();
  
  const handleDrop = (dropIndex: number) => {
      if (draggedItemIndex === null || draggedItemIndex === dropIndex) return;
      const newLayout = [...layout];
      const item = newLayout.splice(draggedItemIndex, 1)[0];
      newLayout.splice(dropIndex, 0, item);
      updateDashboardLayout(newLayout);
      setDraggedItemIndex(null);
  };

  // --- Date Navigation ---
  const navigateMonth = (direction: 'prev' | 'next') => {
    const newDate = new Date(selectedDate);
    newDate.setMonth(newDate.getMonth() + (direction === 'next' ? 1 : -1));
    setSelectedDate(newDate);
  };

  const DateNavigator = () => (
    <div className="flex items-center gap-2 mb-6">
        <div className="flex-1 flex items-center justify-between bg-white dark:bg-slate-800 p-2 rounded-2xl shadow-sm dark:shadow-black/20 border border-slate-100 dark:border-slate-700">
            <button onClick={() => navigateMonth('prev')} className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 transition-colors" aria-label="Mês anterior">
                <Icon name="chevron_left" />
            </button>
            
            <div className="text-center">
                <h2 className="text-lg font-bold text-slate-800 dark:text-white capitalize">
                    {selectedDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
                </h2>
                {isCurrentMonth && <span className="text-[10px] bg-emerald-100 dark:bg-emerald-900 text-emerald-900 dark:text-emerald-100 px-2 py-0.5 rounded-full font-bold">Mês Atual</span>}
            </div>

            <button onClick={() => navigateMonth('next')} className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 transition-colors" aria-label="Próximo mês">
                <Icon name="chevron_right" />
            </button>
        </div>
        
        <button 
            onClick={() => setIsCustomizeOpen(true)}
            className="bg-white dark:bg-slate-800 p-3.5 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 text-slate-800 hover:text-primary-600 hover:border-primary-200 transition-colors"
            aria-label="Organizar dashboard"
        >
            <Icon name="tune" size={24} />
        </button>
    </div>
  );

  // Map IDs to Components
  const componentMap: Record<string, React.ReactElement> = {
      BALANCE: (
        <div className="h-full flex flex-col gap-4">
            <BalanceCard 
                stats={{
                    ...monthStats,
                    totalExpense: monthStats.totArthurpense
                }} 
                showProvisioned={showProvisioned} 
                onToggleProvisioned={() => setShowProvisioned(!showProvisioned)} 
                isCurrentMonth={isCurrentMonth} 
            />
            {isCurrentMonth && <QuickActions />}
        </div>
      ),
      ACCOUNTS: <AccountsWidget accounts={accounts} />,
      CREDIT_CARDS: <CreditCardsWidget creditCards={creditCards} />,
      BUDGETS: <BudgetsWidget budgetsData={budgetsData} />,
      EXPENSES_CHART: <ExpensesChartWidget pieData={pieData} selectedDate={selectedDate} />,
      GAMIFICATION: <GamificationWidget gamification={gamification} />
  };

  // Helper to determine Grid Spans for Desktop
  const getDesktopSpan = (cardId: string) => {
      switch (cardId) {
          case 'BALANCE': return 'md:col-span-4 lg:col-span-4 md:row-span-2'; // Taller main card
          case 'EXPENSES_CHART': return 'md:col-span-4 lg:col-span-4'; 
          case 'CREDIT_CARDS': return 'md:col-span-8 lg:col-span-8'; 
          case 'GAMIFICATION': return 'md:col-span-4 lg:col-span-4';
          case 'ACCOUNTS': return 'md:col-span-4 lg:col-span-4';
          case 'BUDGETS': return 'md:col-span-4 lg:col-span-4';
          default: return 'md:col-span-4 lg:col-span-4';
      }
  };

  return (
    <div className="pb-20 md:pb-0 animate-fade-in">
      <DateNavigator />
      
      {/* Mobile: Vertical Stack | Desktop: Grid Layout */}
      <div className="flex flex-col gap-6 md:grid md:grid-cols-8 lg:grid-cols-12 md:auto-rows-min">
          {layout.map(cardId => (
              <div key={cardId} className={`${getDesktopSpan(cardId)}`}>
                  {componentMap[cardId]}
              </div>
          ))}
      </div>

      {/* Customization Modal */}
      <Modal isOpen={isCustomizeOpen} onClose={() => setIsCustomizeOpen(false)} title="Organizar Dashboard">
         <div className="space-y-2">
             <p className="text-xs text-slate-800 mb-4 px-1">
                Arraste os itens para reordenar a tela inicial.
             </p>
             <div className="space-y-2">
                {layout.map((card, index) => (
                    <div 
                        key={card} 
                        draggable
                        onDragStart={() => handleDragStart(index)}
                        onDragOver={handleDragOver}
                        onDrop={() => handleDrop(index)}
                        className={`flex items-center justify-between p-3 bg-white dark:bg-slate-700 rounded-xl border border-slate-200 dark:border-slate-600 cursor-move transition-all ${
                            draggedItemIndex === index ? 'opacity-50 border-dashed border-primary-500' : 'hover:border-primary-300 dark:hover:border-slate-500'
                        }`}
                    >
                        <div className="flex items-center gap-3">
                            <Icon name="drag_indicator" className="text-slate-300 dark:text-slate-800 cursor-grab active:cursor-grabbing" size={20} />
                            <span className="font-bold text-sm text-slate-700 dark:text-white">{CARD_NAMES[card as DashboardCardType]}</span>
                        </div>
                        <div className="flex gap-1">
                            <button 
                                onClick={() => moveItem(index, 'UP')} 
                                disabled={index === 0}
                                className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-600 disabled:opacity-30 text-slate-800 dark:text-slate-200 transition-colors"
                                aria-label="Mover para cima"
                            >
                                <Icon name="keyboard_arrow_up" size={20} />
                            </button>
                            <button 
                                onClick={() => moveItem(index, 'DOWN')} 
                                disabled={index === layout.length - 1}
                                className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-600 disabled:opacity-30 text-slate-800 dark:text-slate-200 transition-colors"
                                aria-label="Mover para baixo"
                            >
                                <Icon name="keyboard_arrow_down" size={20} />
                            </button>
                        </div>
                    </div>
                ))}
             </div>
             <Button className="mt-4" fullWidth onClick={() => setIsCustomizeOpen(false)}>Concluir</Button>
         </div>
      </Modal>
    </div>
  );
};
