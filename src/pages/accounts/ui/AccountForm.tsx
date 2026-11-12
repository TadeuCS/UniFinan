import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useApp } from '@app/providers/AppProvider';
import { Button, Icon, IconButton, Input, Modal, Card, Badge, EmptyState } from '@shared/ui';
import { useMoney } from '@shared/hooks/useMoney';
import { Account, Transaction } from '@shared/types';
import { BANK_PROVIDERS } from '@shared/config';
import { isInvoiceBill, round2 } from '@shared/lib/finance';
import { dayOf, localDateToStorageISO, parseLocalDate, toLocalISODate } from '@shared/lib/date';

const ACCOUNT_TYPES: { value: Account['type']; label: string; icon: string }[] = [
  { value: 'CHECKING', label: 'Corrente', icon: 'account_balance' },
  { value: 'SAVINGS', label: 'Poupança', icon: 'savings' },
  { value: 'INVESTMENT', label: 'Investimento', icon: 'trending_up' },
  { value: 'CASH', label: 'Dinheiro', icon: 'wallet' },
];

const TYPE_LABEL: Record<Account['type'], string> = {
  CHECKING: 'Conta corrente',
  SAVINGS: 'Poupança',
  INVESTMENT: 'Investimento',
  CASH: 'Dinheiro',
};

export const AccountForm: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { addAccount, updateAccount, removeAccount, addTransaction, accounts, transactions, creditCards } = useApp();
  const { money } = useMoney();

  const existing = id ? accounts.find(a => a.id === id) : undefined;

  const [name, setName] = useState('');
  const [balance, setBalance] = useState('');
  const [type, setType] = useState<Account['type']>('CHECKING');
  const [bankProvider, setBankProvider] = useState<string | undefined>(undefined);
  const [showEditForm, setShowEditForm] = useState(!id);
  const [searchTerm, setSearchTerm] = useState('');
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [error, setError] = useState('');

  // Carrega a conta ao abrir/trocar de id (nao sobrescreve o que o usuario digita quando `accounts` muda)
  useEffect(() => {
    if (!id) return;
    const acc = accounts.find(a => a.id === id);
    if (acc) {
      setName(acc.name);
      setBalance(acc.balance.toString());
      setType(acc.type);
      setBankProvider(acc.bankProvider);
    }
  }, [id]);

  useEffect(() => {
    if (id && !existing) navigate('/accounts');
  }, [id, existing, navigate]);

  const handlePickType = (value: Account['type']) => {
    setType(value);
    if (value === 'CASH') setBankProvider(undefined);
  };

  const handleBankSelect = (bankId: string, bankName: string) => {
    setBankProvider(bankId);
    const isGenericOrEmpty = !name || BANK_PROVIDERS.some(b => b.name === name);
    if (!id && isGenericOrEmpty) setName(bankName);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const value = parseFloat(balance);
    if (!name.trim()) {
      setError('Informe o nome da conta.');
      return;
    }
    if (Number.isNaN(value)) {
      setError(id ? 'Informe o saldo atual.' : 'Informe o saldo inicial.');
      return;
    }
    setError('');

    if (id && existing) {
      // O saldo so muda por lancamento: atualiza os dados mantendo o saldo e lanca a diferenca como ajuste
      updateAccount({ ...existing, name: name.trim(), type, bankProvider });
      const diff = round2(value - existing.balance);
      if (diff !== 0) {
        addTransaction({
          description: 'Ajuste de saldo',
          amount: Math.abs(diff),
          type: diff > 0 ? 'INCOME' : 'EXPENSE',
          categoryId: 'adj',
          accountId: id,
          date: localDateToStorageISO(toLocalISODate()),
        });
      }
      setShowEditForm(false);
    } else {
      addAccount({ name: name.trim(), balance: value, type, bankProvider });
      navigate('/accounts');
    }
  };

  const accountTxs = useMemo(() => {
    if (!id) return [];
    return transactions.filter(t => (t.accountId === id || t.toAccountId === id) && !t.creditCardId && !isInvoiceBill(t));
  }, [id, transactions]);

  // So o que o extrato mostra: lancamentos desta conta, sem compras de cartao nem faturas memo
  const linkedCount = useMemo(() => accountTxs.filter(t => t.accountId === id).length, [id, accountTxs]);
  const linkedCards = useMemo(() => (id ? creditCards.filter(c => c.linkedAccountId === id) : []), [id, creditCards]);
  const blockingCards = linkedCards.map(c => c.name).join(', ');

  const handleDelete = () => {
    if (!id || linkedCards.length > 0) return;
    removeAccount(id);
    setIsDeleteOpen(false);
    navigate('/accounts');
  };

  // Sinal e rotulo vistos desta conta
  const getStyle = (t: Transaction) => {
    const incoming = t.type === 'INCOME' || (t.type === 'TRANSFER' && t.toAccountId === id && t.accountId !== id);
    if (t.type === 'TRANSFER') {
      return incoming
        ? { icon: 'sync_alt', iconBox: 'bg-primary-100 text-primary-800 dark:bg-primary-500/15 dark:text-primary-400', value: 'text-primary-700 dark:text-primary-400', sign: '+', label: 'Transferência recebida' }
        : { icon: 'sync_alt', iconBox: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300', value: 'text-slate-900 dark:text-slate-100', sign: '−', label: 'Transferência enviada' };
    }
    if (incoming) {
      return { icon: 'south_west', iconBox: 'bg-primary-100 text-primary-800 dark:bg-primary-500/15 dark:text-primary-400', value: 'text-primary-700 dark:text-primary-400', sign: '+', label: 'Entrada' };
    }
    return { icon: 'north_east', iconBox: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300', value: 'text-slate-900 dark:text-slate-100', sign: '−', label: 'Saída' };
  };

  const groupedHistory = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    const filtered = accountTxs
      .filter(t => !query || t.description.toLowerCase().includes(query) || t.amount.toString().includes(query))
      .sort((a, b) => (dayOf(b.date) === dayOf(a.date) ? new Date(b.date).getTime() - new Date(a.date).getTime() : dayOf(b.date).localeCompare(dayOf(a.date))));
    const groups = new Map<string, Transaction[]>();
    filtered.forEach(t => {
      const key = dayOf(t.date);
      groups.set(key, [...(groups.get(key) ?? []), t]);
    });
    const today = toLocalISODate();
    const yesterday = toLocalISODate(new Date(Date.now() - 86400000));
    return Array.from(groups.entries()).map(([date, txs]) => ({
      date,
      txs,
      label: date === today ? 'Hoje' : date === yesterday ? 'Ontem' : parseLocalDate(date).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }),
    }));
  }, [accountTxs, searchTerm]);

  const bank = BANK_PROVIDERS.find(b => b.id === (existing?.bankProvider ?? bankProvider));

  return (
    <div className="pb-24 animate-fade-in">
      <div className="flex items-center gap-2 mb-4">
        <IconButton icon="arrow_back" variant="ghost" label="Voltar para contas" onClick={() => navigate('/accounts')} />
        {id && bank && (
          <div aria-hidden="true" className={`size-8 rounded-full flex items-center justify-center text-xs font-bold ${bank.color}`}>{bank.letter}</div>
        )}
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 flex-1 truncate">
          {id ? (showEditForm ? 'Editar conta' : existing?.name ?? '') : 'Nova conta'}
        </h2>
        {id && showEditForm && (
          <IconButton icon="close" variant="ghost" label="Cancelar edição" onClick={() => { setShowEditForm(false); if (existing) { setName(existing.name); setBalance(existing.balance.toString()); setType(existing.type); setBankProvider(existing.bankProvider); setError(''); } }} />
        )}
      </div>

      {/* FORMULARIO */}
      {showEditForm && (
        <form onSubmit={handleSubmit} noValidate className="space-y-5 animate-slide-down">
          <fieldset>
            <legend className="text-sm font-medium text-slate-900 dark:text-slate-100 mb-2">Tipo de conta</legend>
            <div role="radiogroup" aria-label="Tipo de conta" className="grid grid-cols-2 gap-2">
              {ACCOUNT_TYPES.map(t => (
                <button
                  key={t.value}
                  type="button"
                  role="radio"
                  aria-checked={type === t.value}
                  onClick={() => handlePickType(t.value)}
                  className={`min-h-13 rounded-xl px-3.5 flex items-center gap-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${
                    type === t.value
                      ? 'border-2 border-primary-700 bg-primary-50 text-primary-800 dark:border-primary-500 dark:bg-primary-500/15 dark:text-primary-400'
                      : 'border border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  <Icon name={t.icon} size={22} />{t.label}
                </button>
              ))}
            </div>
          </fieldset>

          {type !== 'CASH' && (
            <fieldset>
              <legend className="text-sm font-medium text-slate-900 dark:text-slate-100 mb-2">Banco</legend>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {BANK_PROVIDERS.map(b => (
                  <button
                    key={b.id}
                    type="button"
                    aria-pressed={bankProvider === b.id}
                    onClick={() => handleBankSelect(b.id, b.name)}
                    className={`min-h-18 rounded-xl flex flex-col items-center justify-center gap-1 p-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${
                      bankProvider === b.id
                        ? 'border-2 border-primary-700 bg-primary-50 dark:border-primary-500 dark:bg-primary-500/15'
                        : 'border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                    }`}
                  >
                    <span aria-hidden="true" className={`size-8 rounded-full flex items-center justify-center text-xs font-bold ${b.color}`}>{b.letter}</span>
                    <span className="text-xs font-medium text-slate-900 dark:text-slate-100">{b.name}</span>
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          <div className="space-y-1.5">
            <Input fullWidth label="Nome da conta" value={name} onChange={e => setName(e.target.value)} placeholder="Ex.: Nubank Salário" />
            <p className="text-xs text-slate-600 dark:text-slate-400">Como aparece nas listas.</p>
          </div>

          <div className="space-y-1.5">
            <Input
              fullWidth
              label={id ? 'Saldo atual (R$)' : 'Saldo inicial (R$)'}
              type="number"
              inputMode="decimal"
              step="0.01"
              value={balance}
              onChange={e => setBalance(e.target.value)}
              placeholder="0,00"
              className="tabular-nums"
            />
            {id ? (
              <p role="note" className="flex gap-2 rounded-xl bg-warning-100 dark:bg-warning-500/15 p-3 text-sm text-warning-800 dark:text-warning-300">
                <Icon name="info" size={20} className="shrink-0" />
                <span>Alterar o saldo cria um lançamento de <strong>Ajuste de saldo</strong> com a diferença, para o extrato continuar batendo.</span>
              </p>
            ) : (
              <p className="text-xs text-slate-600 dark:text-slate-400">Quanto há na conta hoje. Pode ser negativo.</p>
            )}
          </div>

          {error && (
            <p role="alert" className="flex items-center gap-1 text-sm text-danger-700 dark:text-danger-400">
              <Icon name="error" size={16} />{error}
            </p>
          )}

          <Button type="submit" fullWidth size="lg">{id ? 'Salvar alterações' : 'Criar conta'}</Button>

          {id && (
            <section aria-label="Zona de exclusão" className="border-t border-slate-200 dark:border-slate-800 pt-5 space-y-2">
              <Button type="button" variant="secondary" fullWidth onClick={() => setIsDeleteOpen(true)} className="text-danger-700 border-danger-200 dark:text-danger-400" icon={<Icon name="delete" size={20} />}>
                Excluir conta
              </Button>
              <p className="text-xs text-slate-600 dark:text-slate-400 text-center">
                {linkedCards.length > 0 ? `Não pode ser excluída enquanto paga a fatura de: ${blockingCards}.` : `Pede confirmação. Os ${linkedCount} lançamentos desta conta também serão excluídos.`}
              </p>
            </section>
          )}
        </form>
      )}

      {/* DETALHE + EXTRATO */}
      {id && existing && !showEditForm && (
        <div className="space-y-4 animate-fade-in">
          <Card padding="md" rounded="lg" aria-label="Saldo da conta" className="space-y-4">
            <div className="space-y-1">
              <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Saldo atual · {TYPE_LABEL[existing.type]}</p>
              <p className="text-3xl font-bold tabular-nums tracking-tight text-slate-900 dark:text-slate-100">{money(existing.balance)}</p>
            </div>
            <nav aria-label="Ações da conta" className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => navigate(`/new-transaction?type=INCOME&accountId=${id}`)}
                className="min-h-16 rounded-xl bg-primary-50 text-primary-800 dark:bg-primary-500/15 dark:text-primary-400 flex flex-col items-center justify-center gap-1 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
              >
                <Icon name="south_west" size={22} />Depositar
              </button>
              <button
                type="button"
                onClick={() => navigate(`/new-transaction?type=TRANSFER&accountId=${id}`)}
                className="min-h-16 rounded-xl bg-accent-50 text-accent-700 dark:bg-accent-500/15 dark:text-accent-400 flex flex-col items-center justify-center gap-1 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
              >
                <Icon name="sync_alt" size={22} />Transferir
              </button>
              <button
                type="button"
                onClick={() => setShowEditForm(true)}
                className="min-h-16 rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 flex flex-col items-center justify-center gap-1 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
              >
                <Icon name="edit" size={22} />Editar
              </button>
            </nav>
          </Card>

          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 pt-1">Extrato da conta</h3>

          <Input
            fullWidth
            type="search"
            aria-label="Buscar nesta conta"
            placeholder="Buscar nesta conta..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />

          {groupedHistory.length > 0 ? (
            <div className="space-y-4">
              {groupedHistory.map(group => (
                <section key={group.date} aria-label={group.label} className="space-y-2">
                  <h4 className="px-1 text-sm font-semibold text-slate-600 dark:text-slate-400 capitalize">{group.label}</h4>
                  <Card padding="none" rounded="lg" className="py-1 divide-y divide-slate-100 dark:divide-slate-800">
                    {group.txs.map(t => {
                      const s = getStyle(t);
                      return (
                        <div key={t.id} className="flex items-center gap-3 px-4 py-2.5 min-h-11">
                          <div aria-hidden="true" className={`size-10 shrink-0 rounded-xl flex items-center justify-center ${s.iconBox}`}>
                            <Icon name={s.icon} size={22} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">{t.description}</p>
                            <p className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                              {s.label}
                              {t.status === 'PENDING' && <Badge variant="warning" size="xs">Agendado</Badge>}
                            </p>
                          </div>
                          <span className={`text-sm font-semibold tabular-nums ${s.value}`}>{s.sign} {money(t.amount)}</span>
                        </div>
                      );
                    })}
                  </Card>
                </section>
              ))}
            </div>
          ) : (
            <Card padding="none" rounded="lg">
              <EmptyState
                icon="receipt_long"
                size="sm"
                title={searchTerm ? 'Nenhuma transação encontrada' : 'Nenhuma movimentação nesta conta'}
                description={searchTerm ? 'Tente outro termo de busca.' : 'Registre uma entrada ou saída para ela aparecer aqui.'}
                action={!searchTerm ? <Button onClick={() => navigate(`/new-transaction?accountId=${id}`)} icon={<Icon name="add" size={20} />}>Nova transação</Button> : undefined}
              />
            </Card>
          )}
        </div>
      )}

      <Modal isOpen={isDeleteOpen} onClose={() => setIsDeleteOpen(false)} title="Excluir conta">
        <div className="space-y-4">
          {linkedCards.length > 0 ? (
            <p role="alert" className="text-sm text-danger-700 dark:text-danger-400">
              Não é possível excluir <strong>{existing?.name}</strong>: ela paga a fatura {linkedCards.length > 1 ? 'dos cartões' : 'do cartão'} {blockingCards}. Troque a conta de pagamento {linkedCards.length > 1 ? 'deles' : 'dele'} e tente de novo.
            </p>
          ) : (
            <p className="text-sm text-slate-700 dark:text-slate-300">
              Excluir <strong>{existing?.name}</strong>? Os {linkedCount} lançamentos desta conta serão apagados permanentemente. Transferências recebidas de outras contas continuam registradas na conta de origem. Essa ação não pode ser desfeita.
            </p>
          )}
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={() => setIsDeleteOpen(false)}>{linkedCards.length > 0 ? 'Entendi' : 'Cancelar'}</Button>
            {linkedCards.length === 0 && <Button variant="danger" className="flex-1" onClick={handleDelete}>Excluir conta</Button>}
          </div>
        </div>
      </Modal>
    </div>
  );
};
