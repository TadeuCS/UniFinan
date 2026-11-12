import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useApp } from '@app/providers/AppProvider';
import { Button, Icon, IconButton, Input, Select, Modal, Card, EmptyState, Badge } from '@shared/ui';
import { useMoney } from '@shared/hooks/useMoney';
import { Transaction } from '@shared/types';
import { invoiceCardIdOf, isInvoiceBill } from '@shared/lib/finance';
import { dayOf, localDateToStorageISO, parseLocalDate, toLocalISODate } from '@shared/lib/date';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

// Cores de dados do cartao (gradientes escolhidos pelo usuario): excecao ao mapa de tokens
const CARD_COLORS = [
  { name: 'Roxo Nubank', value: 'from-purple-600 to-purple-800' },
  { name: 'Laranja Itaú', value: 'from-orange-500 to-orange-700' },
  { name: 'Vermelho Santander', value: 'from-red-600 to-red-800' },
  { name: 'Preto Black', value: 'from-slate-700 to-slate-900' },
  { name: 'Azul Caixa', value: 'from-blue-600 to-blue-800' },
  { name: 'Verde Elo', value: 'from-emerald-600 to-emerald-800' },
  { name: 'Dourado Gold', value: 'from-yellow-500 to-yellow-700' },
  { name: 'Rosa', value: 'from-pink-500 to-pink-700' },
];

const DAYS = Array.from({ length: 31 }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }));
const fmtDay = (iso: string) => parseLocalDate(dayOf(iso)).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '');

export const CreditCardForm: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { addCreditCard, updateCreditCard, payCreditCardInvoice, updateTransaction, accounts, creditCards, transactions, getCardStats } = useApp();
  const { money } = useMoney();

  const payableAccounts = useMemo(() => accounts.filter(a => a.type === 'CHECKING' || a.type === 'SAVINGS'), [accounts]);
  const accountOptions = payableAccounts.map(a => ({ value: a.id, label: `${a.name} · ${money(a.balance)}` }));

  const [name, setName] = useState('');
  const [limit, setLimit] = useState('');
  const [closingDay, setClosingDay] = useState('1');
  const [dueDay, setDueDay] = useState('10');
  const [color, setColor] = useState(CARD_COLORS[0].value);
  const [linkedAccountId, setLinkedAccountId] = useState(payableAccounts[0]?.id || '');
  const [error, setError] = useState('');

  // Pagamento
  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const [payAmount, setPayAmount] = useState('');
  const [payAccountId, setPayAccountId] = useState('');
  const [payDate, setPayDate] = useState(toLocalISODate());
  const [payError, setPayError] = useState('');

  // Edicao de lancamento
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [editTxAmount, setEditTxAmount] = useState('');
  const [editTxDesc, setEditTxDesc] = useState('');
  const [editTxDate, setEditTxDate] = useState('');

  const existingCard = id ? creditCards.find(c => c.id === id) : undefined;

  // Preenche o formulario so ao abrir/trocar de cartao (nao reseta o que o usuario digita)
  useEffect(() => {
    if (!id) return;
    const card = creditCards.find(c => c.id === id);
    if (!card) return;
    setName(card.name);
    setLimit(card.limit.toString());
    setClosingDay(card.closingDay.toString());
    setDueDay(card.dueDay.toString());
    setColor(card.color);
    // Cartao legado com conta CASH/INVESTMENT: o Select so lista contas pagaveis, entao o state segue a opcao exibida
    setLinkedAccountId(payableAccounts.some(a => a.id === card.linkedAccountId) ? card.linkedAccountId : payableAccounts[0]?.id || '');
  }, [id]);

  useEffect(() => {
    if (id && !existingCard) navigate('/cards');
  }, [id, existingCard, navigate]);

  // Valor de "fatura aberta" sempre vem do provider (derivado)
  const openInvoiceAmount = id ? getCardStats(id).openInvoiceAmount : 0;

  // Faturas pendentes do cartao, da mais antiga para a mais nova
  const pendingBills = useMemo(() => {
    if (!id) return [];
    return transactions
      .filter(t => isInvoiceBill(t) && invoiceCardIdOf(t, creditCards) === id && t.status === 'PENDING')
      .sort((a, b) => dayOf(a.date).localeCompare(dayOf(b.date)));
  }, [id, transactions, creditCards]);
  const oldestBill = pendingBills[0];

  const openPayModal = () => {
    setPayAmount(oldestBill ? oldestBill.amount.toString() : '');
    setPayAccountId(existingCard?.linkedAccountId && payableAccounts.some(a => a.id === existingCard.linkedAccountId) ? existingCard.linkedAccountId : payableAccounts[0]?.id || '');
    setPayDate(toLocalISODate());
    setPayError('');
    setIsPayModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const lim = parseFloat(limit);
    if (!name.trim()) return setError('Informe o apelido do cartão.');
    if (!(lim > 0)) return setError('Informe um limite maior que zero.');
    if (!linkedAccountId) return setError('Escolha a conta que paga a fatura. Crie uma conta corrente ou poupança antes.');
    setError('');

    const data = { name: name.trim(), limit: lim, closingDay: parseInt(closingDay), dueDay: parseInt(dueDay), color, linkedAccountId };
    if (id) updateCreditCard({ id, ...data, currentInvoice: 0 /* legado, derivado no provider */ });
    else addCreditCard(data);
    navigate('/cards');
  };

  const handlePayInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(payAmount);
    if (!id || !payAccountId) return setPayError('Escolha a conta de pagamento.');
    if (!(amount > 0)) return setPayError('Informe um valor maior que zero.');
    payCreditCardInvoice(id, payAccountId, amount, localDateToStorageISO(payDate));
    setIsPayModalOpen(false);
  };

  const handleEditTransactionClick = (t: Transaction) => {
    setEditingTransaction(t);
    setEditTxAmount(t.amount.toString());
    setEditTxDesc(t.description);
    setEditTxDate(dayOf(t.date));
  };

  const handleSaveTransactionEdit = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(editTxAmount);
    if (editingTransaction && editTxDesc.trim() && amount > 0 && editTxDate) {
      updateTransaction({ ...editingTransaction, amount, description: editTxDesc.trim(), date: localDateToStorageISO(editTxDate) });
      setEditingTransaction(null);
    }
  };

  const cardTransactions = useMemo(() => {
    if (!id) return [];
    return transactions
      .filter(t => t.creditCardId === id)
      .sort((a, b) => dayOf(b.date).localeCompare(dayOf(a.date)));
  }, [id, transactions]);

  // Historico: compra apos o fechamento vai para a fatura do mes seguinte
  const chartData = useMemo(() => {
    if (!id || cardTransactions.length === 0) return [];
    const today = new Date();
    const closingDayInt = parseInt(closingDay);
    const data: Array<{ name: string; monthKey: string; amount: number }> = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      data.push({ name: d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''), monthKey: `${d.getFullYear()}-${d.getMonth()}`, amount: 0 });
    }
    cardTransactions.forEach(t => {
      if (t.type !== 'EXPENSE') return;
      const d = parseLocalDate(dayOf(t.date));
      const invoiceDate = new Date(d.getFullYear(), d.getMonth() + (d.getDate() > closingDayInt ? 1 : 0), 1);
      const bucket = data.find(b => b.monthKey === `${invoiceDate.getFullYear()}-${invoiceDate.getMonth()}`);
      if (bucket) bucket.amount += t.amount;
    });
    return data;
  }, [cardTransactions, closingDay, id]);

  const shortMoney = (v: number) => (v >= 1000 ? `${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)} mil` : String(Math.round(v)));

  return (
    <div className="pb-4 animate-fade-in relative">
      <div className="flex items-center gap-2 mb-4">
        <IconButton icon="arrow_back" onClick={() => navigate('/cards')} variant="ghost" label="Voltar para cartões" />
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{id ? 'Detalhes do cartão' : 'Novo cartão de crédito'}</h2>
      </div>

      <div className="space-y-4">
        {/* Previa do cartao */}
        <div role="img" aria-label={`Prévia do cartão ${name || 'sem nome'}`} className={`w-full h-44 rounded-card bg-gradient-to-br ${color} p-5 text-white flex flex-col justify-between relative`}>
          <div className="flex justify-between items-center">
            <span className="text-base font-semibold">{name || 'Nome do cartão'}</span>
            <Icon name="contactless" />
          </div>
          <span className="text-sm tabular-nums">Fatura aberta {money(openInvoiceAmount)}</span>
          <div className="flex justify-between text-xs">
            <span>Limite {limit ? money(parseFloat(limit) || 0) : '—'}</span>
            <span>Fecha dia {closingDay} · Vence dia {dueDay}</span>
          </div>
        </div>

        {id && (
          <Card padding="md" rounded="lg" aria-label="Fatura" className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium text-slate-600 dark:text-slate-400">{oldestBill ? 'Fatura a pagar' : 'Fatura aberta'}</span>
              {oldestBill && <Badge variant="warning">Fechada</Badge>}
            </div>
            <p className="text-3xl font-bold tabular-nums tracking-tight text-slate-900 dark:text-slate-100">{money(oldestBill ? oldestBill.amount : openInvoiceAmount)}</p>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {oldestBill
                ? `Vence em ${fmtDay(oldestBill.date)}${pendingBills.length > 1 ? ` · mais ${pendingBills.length - 1} fatura(s) pendente(s)` : ''}`
                : 'Nenhuma fatura fechada pendente. A fatura aberta fecha no dia ' + closingDay + '.'}
            </p>
            <Button fullWidth size="lg" onClick={openPayModal} disabled={payableAccounts.length === 0} icon={<Icon name="payments" size={20} />}>
              {oldestBill ? 'Pagar fatura' : 'Lançar pagamento'}
            </Button>
          </Card>
        )}

        <Card padding="md" rounded="lg">
          <form id="card-form" onSubmit={handleSubmit} noValidate className="space-y-5">
            <Input fullWidth label="Apelido do cartão" value={name} onChange={e => setName(e.target.value)} placeholder="Ex.: Nubank, Azul Visa" />

            <fieldset>
              <legend className="text-sm font-medium text-slate-900 dark:text-slate-100 mb-2">Cor do cartão</legend>
              <div className="flex flex-wrap gap-1">
                {CARD_COLORS.map(c => (
                  <button
                    key={c.value}
                    type="button"
                    aria-label={c.name}
                    aria-pressed={color === c.value}
                    onClick={() => setColor(c.value)}
                    className="size-11 flex items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                  >
                    <span className={`size-8 rounded-full bg-gradient-to-br ${c.value} ${color === c.value ? 'ring-2 ring-slate-900 dark:ring-slate-100 ring-offset-2 dark:ring-offset-slate-900' : ''}`} />
                  </button>
                ))}
              </div>
            </fieldset>

            <Input fullWidth label="Limite total (R$)" type="number" inputMode="decimal" min="0" step="0.01" value={limit} onChange={e => setLimit(e.target.value)} placeholder="0,00" className="tabular-nums" />

            <div className="grid grid-cols-2 gap-3">
              <Select fullWidth label="Dia de fechamento" value={closingDay} onChange={e => setClosingDay(e.target.value)} options={DAYS} />
              <Select fullWidth label="Dia de vencimento" value={dueDay} onChange={e => setDueDay(e.target.value)} options={DAYS} />
            </div>

            <div className="space-y-2">
              {payableAccounts.length > 0 ? (
                <Select fullWidth label="Conta que paga a fatura" value={linkedAccountId} onChange={e => setLinkedAccountId(e.target.value)} options={accountOptions} />
              ) : (
                <p role="alert" className="text-sm text-danger-700 dark:text-danger-400">Nenhuma conta corrente ou poupança disponível para pagar a fatura. Crie uma conta primeiro.</p>
              )}
            </div>

            {error && (
              <p role="alert" className="flex items-center gap-1 text-sm text-danger-700 dark:text-danger-400">
                <Icon name="error" size={16} />{error}
              </p>
            )}
            <Button type="submit" fullWidth size="lg" icon={<Icon name="check" size={20} />}>
              {id ? 'Salvar alterações' : 'Cadastrar cartão'}
            </Button>
          </form>
        </Card>

        {id && (
          <>
            <Card padding="md" rounded="lg" aria-label="Histórico de faturas" className="space-y-3">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">Histórico de faturas</h3>
              {chartData.some(d => d.amount > 0) ? (
                <div className="h-52 w-full" role="img" aria-label="Gráfico de barras com o valor da fatura dos últimos 12 meses">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 10, right: 0, left: -10, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" strokeOpacity={0.5} />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} dy={8} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} tickFormatter={shortMoney} />
                      <Tooltip cursor={{ fill: 'rgba(100,116,139,0.1)' }} contentStyle={{ borderRadius: '12px', border: 'none', backgroundColor: '#fff', color: '#0f172a' }} formatter={(value: number) => [money(value), 'Fatura']} />
                      <Bar dataKey="amount" fill="#4f46e5" radius={[4, 4, 0, 0]} barSize={20} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="h-28 flex items-center justify-center text-sm text-slate-600 dark:text-slate-400 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl">Sem histórico de faturas.</p>
              )}
            </Card>

            <Card padding="none" rounded="lg" aria-label="Lançamentos no cartão" className="py-1">
              <h3 className="px-4 pt-3 pb-1 text-base font-semibold text-slate-900 dark:text-slate-100">Lançamentos no cartão</h3>
              {cardTransactions.length > 0 ? (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {cardTransactions.map(t => (
                    <li key={t.id}>
                      <button
                        type="button"
                        onClick={() => handleEditTransactionClick(t)}
                        aria-label={`Editar lançamento ${t.description}`}
                        className="w-full flex items-center gap-3 px-4 py-2.5 min-h-11 text-left hover:bg-slate-50 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500"
                      >
                        <div aria-hidden="true" className="size-10 shrink-0 rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 flex items-center justify-center">
                          <Icon name="credit_card" size={22} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">{t.description}</p>
                          <p className="text-xs text-slate-600 dark:text-slate-400">
                            {fmtDay(t.date)}{t.installmentTotal ? ` · ${t.installmentCurrent}/${t.installmentTotal}` : ''}
                          </p>
                        </div>
                        <span className="text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">{money(t.amount)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState icon="receipt_long" size="sm" title="Nenhuma compra neste cartão" description="As compras no cartão aparecem aqui e compõem a fatura." action={<Button variant="secondary" onClick={() => navigate('/new-transaction')} icon={<Icon name="add" size={20} />}>Nova compra</Button>} />
              )}
            </Card>
          </>
        )}
      </div>

      {/* Pagar fatura */}
      <Modal isOpen={isPayModalOpen} onClose={() => setIsPayModalOpen(false)} title="Pagar fatura">
        <form onSubmit={handlePayInvoice} noValidate className="space-y-4">
          {oldestBill ? (
            <p className="text-sm text-slate-700 dark:text-slate-300">
              Fatura mais antiga em aberto: <strong className="tabular-nums">{money(oldestBill.amount)}</strong>, vence em {fmtDay(oldestBill.date)}.
            </p>
          ) : (
            <p className="text-sm text-slate-700 dark:text-slate-300">Não há fatura fechada pendente. Informe o valor do pagamento.</p>
          )}
          <Select fullWidth label="Pagar com a conta" value={payAccountId} onChange={e => setPayAccountId(e.target.value)} options={accountOptions} />
          <Input fullWidth label="Valor do pagamento (R$)" type="number" inputMode="decimal" min="0" step="0.01" value={payAmount} onChange={e => setPayAmount(e.target.value)} className="tabular-nums" />
          {oldestBill && parseFloat(payAmount) > 0 && parseFloat(payAmount) < oldestBill.amount && (
            <p className="text-sm text-warning-800 dark:text-warning-300 flex gap-1.5">
              <Icon name="warning" size={18} className="shrink-0" />
              Pagamento parcial: restam {money(oldestBill.amount - parseFloat(payAmount))} em aberto nesta fatura.
            </p>
          )}
          <Input fullWidth label="Data do pagamento" type="date" value={payDate} onChange={e => setPayDate(e.target.value)} />
          {payError && <p role="alert" className="text-sm text-danger-700 dark:text-danger-400">{payError}</p>}
          <Button type="submit" fullWidth size="lg" icon={<Icon name="check_circle" />}>Confirmar pagamento</Button>
        </form>
      </Modal>

      {/* Editar lancamento */}
      <Modal isOpen={!!editingTransaction} onClose={() => setEditingTransaction(null)} title="Editar lançamento">
        {editingTransaction && (
          <form onSubmit={handleSaveTransactionEdit} className="space-y-4">
            <Input fullWidth label="Descrição" value={editTxDesc} onChange={e => setEditTxDesc(e.target.value)} required />
            <Input fullWidth label="Valor (R$)" type="number" inputMode="decimal" min="0" step="0.01" value={editTxAmount} onChange={e => setEditTxAmount(e.target.value)} required className="tabular-nums" />
            <Input fullWidth label="Data" type="date" value={editTxDate} onChange={e => setEditTxDate(e.target.value)} required />
            <div className="flex gap-2">
              <Button type="button" variant="secondary" onClick={() => setEditingTransaction(null)} className="flex-1">Cancelar</Button>
              <Button type="submit" className="flex-1">Salvar</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
