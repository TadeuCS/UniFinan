
import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Icon } from '../ui/Icon';
import { useFinancialStats } from '../../hooks/useFinancialStats';
import { BalanceCard } from '../dashboard/BalanceCard';
import { QuickActions } from '../dashboard/QuickActions';
import { 
    AccountsWidget, 
    CreditCardsWidget, 
    BudgetsWidget, 
    ExpensesChartWidget, 
    GamificationWidget 
} from '../dashboard/DashboardWidgets';

export const Dashboard: React.FC = () => {
  const { accounts, creditCards, gamification, settings } = useApp();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showProvisioned, setShowProvisioned] = useState(true);

  // Hook handles all math logic
  const { monthStats, pieData, budgetsData, isCurrentMonth } = useFinancialStats(selectedDate, showProvisioned);

  // Layout Config
  const layout = settings.dashboardLayout || ['BALANCE', 'ACCOUNTS', 'CREDIT_CARDS', 'BUDGETS', 'EXPENSES_CHART', 'GAMIFICATION'];

  // --- Date Navigation ---
  const navigateMonth = (direction: 'prev' | 'next') => {
    const newDate = new Date(selectedDate);
    newDate.setMonth(newDate.getMonth() + (direction === 'next' ? 1 : -1));
    setSelectedDate(newDate);
  };

  const DateNavigator = () => (
    <div className="flex items-center justify-between bg-white dark:bg-slate-800 p-2 rounded-2xl shadow-sm dark:shadow-black/20 border border-slate-100 dark:border-slate-700 mb-6 w-full">
         <button onClick={() => navigateMonth('prev')} className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 transition-colors">
            <Icon name="chevron_left" />
         </button>
         
         <div className="text-center">
            <h2 className="text-lg font-bold text-slate-800 dark:text-white capitalize">
                {selectedDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
            </h2>
            {isCurrentMonth && <span className="text-[10px] bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-bold">Mês Atual</span>}
         </div>

         <button onClick={() => navigateMonth('next')} className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 transition-colors">
            <Icon name="chevron_right" />
         </button>
    </div>
  );

  // Map IDs to Components
  const componentMap: Record<string, React.ReactElement> = {
      BALANCE: (
        <div className="h-full flex flex-col gap-4">
            <BalanceCard 
                stats={monthStats} 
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
    </div>
  );
};
