import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '@app/providers/AppProvider';
import { useMoney } from '@shared/hooks';
import { Icon, Button, IconButton, EmptyState } from '@shared/ui';
import { BANK_PROVIDERS } from '@shared/config';
import { PageHeader, CARD_CLASS } from './PageHeader';

const ACCOUNT_TYPE_LABEL: Record<string, string> = {
  CHECKING: 'Conta corrente',
  INVESTMENT: 'Investimento',
  SAVINGS: 'Poupança',
  CASH: 'Dinheiro'
};

export const AccountsListView: React.FC = () => {
  const { accounts, settings, toggleBalanceVisibility } = useApp();
  const { money } = useMoney();
  const navigate = useNavigate();
  const total = accounts.reduce((s, a) => s + a.balance, 0);

  return (
    <div className="pb-20 space-y-4 animate-fade-in">
      <PageHeader
        title="Contas"
        action={
          <IconButton
            icon={settings.isBalanceHidden ? 'visibility_off' : 'visibility'}
            variant="ghost"
            label={settings.isBalanceHidden ? 'Mostrar valores' : 'Ocultar valores'}
            onClick={toggleBalanceVisibility}
          />
        }
      />

      {accounts.length === 0 ? (
        <div className={CARD_CLASS}>
          <EmptyState
            icon="account_balance"
            title="Nenhuma conta ainda"
            description="Cadastre onde seu dinheiro está (banco, poupança ou carteira) para ver o saldo real."
            action={<Button onClick={() => navigate('/new-account')} icon={<Icon name="add" size={20} />}>Cadastrar primeira conta</Button>}
          />
        </div>
      ) : (
        <>
          <div className={`${CARD_CLASS} p-5`}>
            <p className="text-sm text-slate-600 dark:text-slate-400">Patrimônio total em contas</p>
            <p className={`text-4xl font-bold tabular-nums mt-1 ${total < 0 ? 'text-danger-700 dark:text-danger-400' : 'text-slate-900 dark:text-slate-100'}`}>{money(total)}</p>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-2">
              Inclui poupança e investimentos · soma de {accounts.length} {accounts.length === 1 ? 'conta' : 'contas'} · cartões de crédito não entram
            </p>
          </div>

          <div className="grid gap-3">
            {accounts.map(acc => {
              const bank = BANK_PROVIDERS.find(b => b.id === acc.bankProvider);
              return (
                <Link
                  key={acc.id}
                  to={`/edit-account/${acc.id}`}
                  className={`${CARD_CLASS} min-h-16 p-4 flex justify-between items-center gap-3 active:scale-[0.99] transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`size-11 rounded-xl flex items-center justify-center text-white font-bold shrink-0 ${bank?.color || 'bg-slate-500'}`}>
                      {bank ? bank.letter : <Icon name={acc.type === 'CASH' ? 'wallet' : 'account_balance'} size={20} />}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">{acc.name}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-400">{ACCOUNT_TYPE_LABEL[acc.type] ?? 'Conta'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <span className={`font-semibold tabular-nums ${acc.balance < 0 ? 'text-danger-700 dark:text-danger-400' : 'text-slate-900 dark:text-slate-100'}`}>{money(acc.balance)}</span>
                    <Icon name="chevron_right" className="text-slate-500" size={20} />
                  </div>
                </Link>
              );
            })}
          </div>

          <Button fullWidth variant="secondary" onClick={() => navigate('/new-account')} icon={<Icon name="add" size={20} />}>Nova conta</Button>
        </>
      )}
    </div>
  );
};
