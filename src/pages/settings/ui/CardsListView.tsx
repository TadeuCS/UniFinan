import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '@app/providers/AppProvider';
import { useMoney } from '@shared/hooks';
import { Icon, Button, IconButton, EmptyState } from '@shared/ui';
import { PageHeader, CARD_CLASS } from './PageHeader';

const shortDate = (d: Date) => d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '');

export const CardsListView: React.FC = () => {
  const { creditCards, getCardStats } = useApp();
  const { money } = useMoney();
  const navigate = useNavigate();
  const monthName = new Date().toLocaleDateString('pt-BR', { month: 'long' });
  // Fatura aberta derivada (B15): nunca o campo legado
  const totalInvoices = creditCards.reduce((s, c) => s + c.currentInvoice, 0);

  return (
    <div className="pb-20 space-y-4 animate-fade-in">
      <PageHeader
        title="Cartões de crédito"
        action={<IconButton icon="upload_file" variant="ghost" label="Importar fatura em PDF" onClick={() => navigate('/import-invoice')} />}
      />

      {creditCards.length === 0 ? (
        <div className={CARD_CLASS}>
          <EmptyState
            icon="credit_card"
            title="Nenhum cartão ainda"
            description="Cadastre seus cartões para acompanhar fatura, vencimento e limite."
            action={<Button onClick={() => navigate('/new-credit-card')} icon={<Icon name="add" size={20} />}>Cadastrar primeiro cartão</Button>}
          />
        </div>
      ) : (
        <>
          <div className={`${CARD_CLASS} p-5`}>
            <p className="text-sm text-slate-600 dark:text-slate-400">Faturas abertas ({monthName})</p>
            <p className="text-4xl font-bold tabular-nums text-slate-900 dark:text-slate-100 mt-1">{money(totalInvoices)}</p>
          </div>

          <div className="grid gap-3">
            {creditCards.map(card => {
              const stats = getCardStats(card.id);
              const pct = card.limit > 0 ? Math.min(100, Math.round((card.currentInvoice / card.limit) * 100)) : 0;
              return (
                <Link
                  key={card.id}
                  to={`/edit-credit-card/${card.id}`}
                  className={`${CARD_CLASS} p-5 block active:scale-[0.99] transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500`}
                >
                  <div className="flex items-center gap-3 mb-4">
                    <div className={`w-11 h-8 rounded-lg bg-gradient-to-br ${card.color} flex items-center justify-center text-white shrink-0`}>
                      <Icon name="credit_card" size={18} />
                    </div>
                    <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">{card.name}</p>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-400">Fatura atual</p>
                  <p className="font-bold text-2xl tabular-nums text-slate-900 dark:text-slate-100">{money(card.currentInvoice)}</p>
                  <div
                    className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 mt-3 overflow-hidden"
                    role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}
                    aria-label={`Fatura usa ${pct}% do limite de ${card.name}`}
                  >
                    <div className={`h-full rounded-full ${pct >= 90 ? 'bg-warning-600' : 'bg-accent-600'}`} style={{ width: `${pct}%` }} />
                  </div>
                  <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400 mt-2 gap-2 flex-wrap">
                    <span>Fecha {shortDate(stats.nextClosingDate)} · Vence {shortDate(stats.nextDueDate)}</span>
                    <span className="tabular-nums">Limite {money(card.limit)}</span>
                  </div>
                </Link>
              );
            })}
          </div>

          <Button fullWidth variant="secondary" onClick={() => navigate('/new-credit-card')} icon={<Icon name="add" size={20} />}>Novo cartão</Button>
        </>
      )}
    </div>
  );
};
