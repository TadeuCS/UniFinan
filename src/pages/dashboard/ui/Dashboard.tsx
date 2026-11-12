
import React, { useState } from 'react';
import { useApp } from '@app/providers/AppProvider';
import { Icon, DateNavigator, EmptyState } from '@shared/ui';
import { useFinancialStats } from '@shared/hooks';
import { BalanceCard } from '@widgets/balance-card/ui/BalanceCard';
import { QuickActions } from '@widgets/quick-actions/ui/QuickActions';
import { Button, Modal, IconButton } from '@shared/ui';
import { ALL_DASHBOARD_CARDS, DEFAULT_DASHBOARD_LAYOUT } from '@shared/config/constants';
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
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showProvisioned, setShowProvisioned] = useState(true);

  // Customization State
  const [isCustomizeOpen, setIsCustomizeOpen] = useState(false);

  // Hook handles all math logic
  const { monthStats, pieData, budgetsData, isCurrentMonth } = useFinancialStats(selectedDate, showProvisioned);

  // Layout Config
  const layout = (settings.dashboardLayout || DEFAULT_DASHBOARD_LAYOUT).filter(c => ALL_DASHBOARD_CARDS.includes(c));

  const CARD_NAMES: Record<DashboardCardType, string> = {
      BALANCE: 'Saldo e ações rápidas',
      ACCOUNTS: 'Contas',
      CREDIT_CARDS: 'Cartões',
      BUDGETS: 'Orçamentos',
      EXPENSES_CHART: 'Despesas por categoria',
      GAMIFICATION: 'Nível e conquistas'
  };

  // --- Organizar: mostrar/ocultar e reordenar (setas acessiveis) ---
  const moveItem = (index: number, direction: 'UP' | 'DOWN') => {
      const target = direction === 'UP' ? index - 1 : index + 1;
      if (target < 0 || target >= layout.length) return;
      const newLayout = [...layout];
      [newLayout[index], newLayout[target]] = [newLayout[target], newLayout[index]];
      updateDashboardLayout(newLayout);
  };

  const toggleCard = (card: DashboardCardType) => {
      if (layout.includes(card)) updateDashboardLayout(layout.filter(c => c !== card));
      else updateDashboardLayout([...layout, card]);
  };

  const hiddenCards = ALL_DASHBOARD_CARDS.filter(c => !layout.includes(c));

  const dateNavigator = (
    <div className="flex items-center gap-2 mb-6">
        <DateNavigator date={selectedDate} onChange={setSelectedDate} format="month-year" className="flex-1" />

        <button 
            onClick={() => setIsCustomizeOpen(true)}
            className="size-12 shrink-0 flex items-center justify-center bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            aria-label="Organizar início"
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
    <div className="animate-fade-in">
      {dateNavigator}
      
      {/* Mobile: Vertical Stack | Desktop: Grid Layout */}
      <div className="flex flex-col gap-6 md:grid md:grid-cols-8 lg:grid-cols-12 md:auto-rows-min">
          {layout.map(cardId => (
              <div key={cardId} className={`${getDesktopSpan(cardId)}`}>
                  {componentMap[cardId]}
              </div>
          ))}
      </div>

      {layout.length === 0 && (
          <EmptyState icon="dashboard_customize" title="Nenhum card visível" description="Escolha o que mostrar na tela inicial." action={<Button onClick={() => setIsCustomizeOpen(true)}>Organizar início</Button>} />
      )}

      <Modal isOpen={isCustomizeOpen} onClose={() => setIsCustomizeOpen(false)} title="Organizar início">
         <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">Escolha o que aparece e use as setas para mudar a ordem.</p>
         <ul className="space-y-2">
            {layout.map((card, index) => (
                <li key={card} className="flex items-center gap-2 p-2 pl-3 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                    <span className="flex-1 text-sm font-medium">{CARD_NAMES[card]}</span>
                    <IconButton icon="keyboard_arrow_up" variant="ghost" label={`Mover ${CARD_NAMES[card]} para cima`} onClick={() => moveItem(index, 'UP')} disabled={index === 0} />
                    <IconButton icon="keyboard_arrow_down" variant="ghost" label={`Mover ${CARD_NAMES[card]} para baixo`} onClick={() => moveItem(index, 'DOWN')} disabled={index === layout.length - 1} />
                    <IconButton icon="visibility" variant="ghost" label={`Ocultar ${CARD_NAMES[card]}`} onClick={() => toggleCard(card)} />
                </li>
            ))}
            {hiddenCards.map(card => (
                <li key={card} className="flex items-center gap-2 p-2 pl-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700">
                    <span className="flex-1 text-sm text-slate-600 dark:text-slate-400">{CARD_NAMES[card]} (oculto)</span>
                    <IconButton icon="visibility_off" variant="ghost" label={`Mostrar ${CARD_NAMES[card]}`} onClick={() => toggleCard(card)} />
                </li>
            ))}
         </ul>
         <div className="flex gap-2 mt-4">
            <Button variant="secondary" fullWidth onClick={() => updateDashboardLayout([...DEFAULT_DASHBOARD_LAYOUT])}>Restaurar padrão</Button>
            <Button fullWidth onClick={() => setIsCustomizeOpen(false)}>Concluir</Button>
         </div>
      </Modal>
    </div>
  );
};
