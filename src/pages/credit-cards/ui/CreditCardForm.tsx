
import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useApp } from '@app/providers/AppProvider';
import { Button } from '@shared/ui';
import { Icon } from '@shared/ui';
import { Modal } from '@shared/ui';
import { Transaction } from '@shared/types';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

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

export const CreditCardForm: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { addCreditCard, updateCreditCard, payCreditCardInvoice, updateTransaction, accounts, creditCards, transactions, getCardStats } = useApp();

  const [name, setName] = useState('');
  const [limit, setLimit] = useState('');
  const [closingDay, setClosingDay] = useState('1');
  const [dueDay, setDueDay] = useState('10');
  const [color, setColor] = useState(CARD_COLORS[0].value);
  const [linkedAccountId, setLinkedAccountId] = useState(accounts[0]?.id || '');
  
  // Computed stats for display
  const [stats, setStats] = useState({ openInvoiceAmount: 0 });

  // Payment Modal State
  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const [payAmount, setPayAmount] = useState('');
  const [payAccountId, setPayAccountId] = useState('');
  const [payDate, setPayDate] = useState(new Date().toISOString().split('T')[0]);

  // Edit Transaction State
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [editTxAmount, setEditTxAmount] = useState('');
  const [editTxDesc, setEditTxDesc] = useState('');
  const [editTxDate, setEditTxDate] = useState('');

  useEffect(() => {
    if (id) {
      const existingCard = creditCards.find(c => c.id === id);
      if (existingCard) {
        setName(existingCard.name);
        setLimit(existingCard.limit.toString());
        setClosingDay(existingCard.closingDay.toString());
        setDueDay(existingCard.dueDay.toString());
        setColor(existingCard.color);
        setLinkedAccountId(existingCard.linkedAccountId);
        
        // Get dynamic stats
        const cardStats = getCardStats(id);
        setStats({ openInvoiceAmount: cardStats.openInvoiceAmount });
        
        // Initialize payment form with CLOSED BILLS if any, otherwise 0
        // Find pending bill transactions
        const pendingBill = transactions.find(t => 
            t.description.startsWith(`Fatura ${existingCard.name}`) && t.status === 'PENDING'
        );
        
        setPayAmount(pendingBill ? pendingBill.amount.toString() : '0');
        setPayAccountId(existingCard.linkedAccountId || accounts[0]?.id || '');
      } else {
        navigate('/');
      }
    }
  }, [id, creditCards, navigate, accounts, transactions]); // Depend on transactions to update stats

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!name || !limit || !linkedAccountId) {
      alert("Por favor, preencha todos os campos obrigatórios.");
      return;
    }

    if (id) {
      updateCreditCard({
        id,
        name,
        limit: parseFloat(limit),
        closingDay: parseInt(closingDay),
        dueDay: parseInt(dueDay),
        color,
        linkedAccountId,
        currentInvoice: 0 // Legacy field, ignored
      });
    } else {
      addCreditCard({
        name,
        limit: parseFloat(limit),
        closingDay: parseInt(closingDay),
        dueDay: parseInt(dueDay),
        color,
        linkedAccountId
      });
    }

    navigate('/');
  };

  const handlePayInvoice = (e: React.FormEvent) => {
      e.preventDefault();
      if (!id || !payAmount || !payAccountId) return;
      
      payCreditCardInvoice(id, payAccountId, parseFloat(payAmount), new Date(payDate).toISOString());
      setIsPayModalOpen(false);
  };

  // --- Logic for Transaction Editing ---
  const handleEditTransactionClick = (t: Transaction) => {
    setEditingTransaction(t);
    setEditTxAmount(t.amount.toString());
    setEditTxDesc(t.description);
    setEditTxDate(t.date.split('T')[0]);
  };

  const handleSaveTransactionEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingTransaction && editTxAmount && editTxDesc) {
      updateTransaction({
        ...editingTransaction,
        amount: parseFloat(editTxAmount),
        description: editTxDesc,
        date: new Date(editTxDate).toISOString()
      });
      setEditingTransaction(null);
    }
  };

  // --- Logic for Details View (Edit Mode) ---
  const cardTransactions = useMemo(() => {
    if (!id) return [];
    return transactions
      .filter(t => t.creditCardId === id)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [id, transactions]);

  // Chart Data
  const chartData = useMemo(() => {
    if (!id || cardTransactions.length === 0) return [];
    const today = new Date();
    const data: Array<{ name: string; fullDate: Date; monthKey: string; amount: number }> = [];
    const closingDayInt = parseInt(closingDay);
    for (let i = 11; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const monthKey = `${d.getFullYear()}-${d.getMonth()}`;
      data.push({
        name: d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''),
        fullDate: d,
        monthKey: monthKey,
        amount: 0
      });
    }
    cardTransactions.forEach(t => {
      if (t.type !== 'EXPENSE') return;
      const tDate = new Date(t.date);
      let invoiceDate = new Date(tDate);
      if (tDate.getDate() > closingDayInt) invoiceDate.setMonth(invoiceDate.getMonth() + 1);
      const key = `${invoiceDate.getFullYear()}-${invoiceDate.getMonth()}`;
      const bucket = data.find(d => d.monthKey === key);
      if (bucket) bucket.amount += t.amount;
    });
    return data;
  }, [cardTransactions, closingDay, id]);

  return (
    <div className="pb-32 animate-fade-in relative">
      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => navigate('/')} className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
          <Icon name="arrow_back" className="text-slate-600 dark:text-slate-300" />
        </button>
        <h2 className="text-xl font-bold text-slate-800 dark:text-white">{id ? 'Detalhes do Cartão' : 'Novo Cartão de Crédito'}</h2>
      </div>

      <div className="bg-white dark:bg-slate-800 p-6 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-700 mb-6">
        {/* Card Preview */}
        <div className={`w-full aspect-video rounded-2xl bg-gradient-to-br ${color} p-6 text-white shadow-lg dark:shadow-black/50 mb-8 relative overflow-hidden transition-all duration-500`}>
          <div className="absolute top-0 right-0 p-4 opacity-20">
            <Icon name="contactless" size={48} />
          </div>
          
          {/* Quick Action: Pay Invoice (Visible in Edit Mode) */}
          {id && (
            <div className="absolute top-4 right-4 z-20">
               <button 
                  onClick={(e) => { e.preventDefault(); setIsPayModalOpen(true); }} 
                  className="bg-white/20 hover:bg-white/30 text-white p-2 rounded-full backdrop-blur-md transition-colors shadow-sm" 
                  title="Pagar Fatura"
               >
                   <Icon name="payments" size={20} />
               </button>
            </div>
          )}

          <div className="h-full flex flex-col justify-between relative z-10">
            <div className="flex justify-between items-start">
               <Icon name="credit_card" />
               <span className="font-mono text-sm opacity-80">Crédito</span>
            </div>
            <div>
               <p className="font-bold text-lg mb-1">{name || 'Nome do Cartão'}</p>
               <p className="text-sm opacity-90">
                   Fatura Aberta: R$ {stats.openInvoiceAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
               </p>
            </div>
            <div className="flex justify-between text-xs opacity-80 mt-2">
               <span>Fechamento: dia {closingDay}</span>
               <span>Vence: dia {dueDay}</span>
            </div>
          </div>
        </div>

        {/* Form Inputs */}
        <div className="space-y-6">
          <div>
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-2 pl-2">Apelido do Cartão</label>
            <input 
              type="text" 
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-2xl py-4 px-4 text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all placeholder:text-slate-300"
              placeholder="Ex: Nubank, Azul Visa..."
              required
            />
          </div>

          <div>
             <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-2 pl-2">Cor do Cartão</label>
             <div className="flex flex-wrap gap-2">
               {CARD_COLORS.map(c => (
                 <button
                   key={c.value}
                   type="button"
                   onClick={() => setColor(c.value)}
                   className={`w-8 h-8 rounded-full bg-gradient-to-br ${c.value} transition-transform ${color === c.value ? 'scale-125 ring-2 ring-slate-800 ring-offset-2' : 'hover:scale-110'}`}
                   title={c.name}
                 />
               ))}
             </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-2 pl-2">Limite Total</label>
            <div className="relative group">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold group-focus-within:text-primary-500 transition-colors">R$</span>
              <input 
                type="number" 
                step="0.01"
                value={limit}
                onChange={e => setLimit(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-2xl py-4 pl-12 pr-4 text-xl font-bold text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                placeholder="0,00"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
             <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-2 pl-2">Dia Fechamento</label>
                <select value={closingDay} onChange={e => setClosingDay(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-2xl py-4 px-4 text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500">
                  {Array.from({length: 31}, (_, i) => i + 1).map(d => (<option key={d} value={d}>{d}</option>))}
                </select>
             </div>
             <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-2 pl-2">Dia Vencimento</label>
                <select value={dueDay} onChange={e => setDueDay(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-2xl py-4 px-4 text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500">
                  {Array.from({length: 31}, (_, i) => i + 1).map(d => (<option key={d} value={d}>{d}</option>))}
                </select>
             </div>
          </div>

          <div className="bg-indigo-50 dark:bg-indigo-900/20 p-4 rounded-2xl border border-indigo-100 dark:border-indigo-800">
             <div className="flex items-center gap-2 mb-3">
               <Icon name="link" className="text-indigo-600 dark:text-indigo-300" />
               <span className="font-bold text-indigo-900 dark:text-indigo-200">Vínculo de Pagamento</span>
             </div>
             <p className="text-xs text-indigo-700 dark:text-indigo-300 mb-3 leading-relaxed">
               Selecione a conta bancária que será usada para pagar a fatura deste cartão.
             </p>
             <select
                value={linkedAccountId}
                onChange={e => setLinkedAccountId(e.target.value)}
                className="w-full bg-white dark:bg-slate-800 border border-indigo-200 dark:border-indigo-700 rounded-xl py-3 px-4 text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
             >
               {accounts.filter(a => a.type === 'CHECKING' || a.type === 'SAVINGS').map(acc => (
                 <option key={acc.id} value={acc.id}>{acc.name} (R$ {acc.balance.toFixed(2)})</option>
               ))}
               {accounts.length === 0 && <option value="">Nenhuma conta disponível</option>}
             </select>
          </div>
        </div>
      </div>

      {/* --- DETAILS SECTION (Only in Edit Mode) --- */}
      {id && (
        <div className="space-y-6 animate-fade-in">
          
          {/* Invoice Chart */}
          <div className="bg-white dark:bg-slate-800 p-5 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-700">
             <div className="flex items-center gap-2 mb-4 px-2">
                <Icon name="bar_chart" className="text-slate-400" />
                <h3 className="font-bold text-slate-700 dark:text-white">Histórico de Faturas</h3>
             </div>
             {chartData.some(d => d.amount > 0) ? (
               <div className="h-52 w-full">
                 <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                       <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" strokeOpacity={0.5} />
                       <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10 }} dy={10} />
                       <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10 }} tickFormatter={(value) => `K${(value/1000).toFixed(0)}`} />
                       <Tooltip 
                            cursor={{ fill: 'rgba(255,255,255,0.1)' }} 
                            contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', backgroundColor: '#fff', color: '#333' }} 
                            formatter={(value: number) => [`R$ ${value.toFixed(2)}`, 'Fatura']} 
                        />
                       <Bar dataKey="amount" fill="#6366f1" radius={[4, 4, 0, 0]} barSize={20} animationDuration={1500} />
                    </BarChart>
                 </ResponsiveContainer>
               </div>
             ) : (
                <div className="h-32 flex items-center justify-center text-slate-400 text-sm border-2 border-dashed border-slate-100 dark:border-slate-700 rounded-2xl">
                   Sem histórico de faturas.
                </div>
             )}
          </div>

          {/* Transactions List */}
          <div>
            <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-4 px-2 flex items-center gap-2">
               <Icon name="receipt_long" className="text-slate-400" />
               Lançamentos no Cartão
            </h3>
            
            {cardTransactions.length > 0 ? (
              <div className="space-y-3">
                {cardTransactions.map((t) => (
                  <div key={t.id} onClick={() => handleEditTransactionClick(t)} className="bg-white dark:bg-slate-800 p-4 rounded-2xl flex justify-between items-center border border-slate-50 dark:border-slate-700 shadow-sm active:scale-98 transition-transform cursor-pointer">
                     <div className="flex items-center gap-3">
                         <div className="w-10 h-10 rounded-full flex items-center justify-center bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-300">
                             <Icon name="edit" size={18} />
                         </div>
                         <div className="flex flex-col">
                            <span className="font-bold text-slate-800 dark:text-white text-sm">{t.description}</span>
                            <span className="text-xs text-slate-400">{new Date(t.date).toLocaleDateString()}</span>
                         </div>
                     </div>
                     <div className="text-right">
                       <span className="font-bold text-slate-700 dark:text-white block">
                           R$ {t.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                       </span>
                       {t.installmentTotal && (
                         <span className="text-[10px] bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 px-1.5 py-0.5 rounded font-medium">
                           {t.installmentCurrent}/{t.installmentTotal}
                         </span>
                       )}
                     </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700 border-dashed">
                 <p className="text-slate-500 font-medium">Nenhuma compra neste cartão.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* --- FIXED BOTTOM ACTION BAR --- */}
      <div className="fixed bottom-0 left-0 right-0 p-4 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex items-center gap-3 z-50 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
        {id ? (
            <>
               <Button type="button" variant="secondary" onClick={handleSubmit} className="flex-1 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 shadow-none border border-slate-200 dark:border-slate-700">
                  Salvar
               </Button>
               <Button type="button" onClick={() => setIsPayModalOpen(true)} className="flex-[2]" icon={<Icon name="payments" size={20} />}>
                  {parseFloat(payAmount) > 0 ? 'Pagar Fatura' : 'Lançar Pagamento'}
               </Button>
            </>
        ) : (
            <Button type="button" onClick={handleSubmit} fullWidth icon={<Icon name="check" size={20} />}>
               Cadastrar Cartão
            </Button>
        )}
      </div>

      {/* PAY INVOICE MODAL */}
      <Modal isOpen={isPayModalOpen} onClose={() => setIsPayModalOpen(false)} title="Pagar Fatura">
        <form onSubmit={handlePayInvoice} className="space-y-4">
           <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Conta de Pagamento</label>
              <select 
                value={payAccountId} 
                onChange={e => setPayAccountId(e.target.value)} 
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-800"
                required
              >
                  {accounts.filter(a => a.type === 'CHECKING' || a.type === 'SAVINGS').map(acc => (
                      <option key={acc.id} value={acc.id}>{acc.name} (R$ {acc.balance.toLocaleString('pt-BR')})</option>
                  ))}
              </select>
           </div>
           <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Valor do Pagamento</label>
              <div className="relative">
                 <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">R$</span>
                 <input 
                   type="number" step="0.01" value={payAmount} onChange={e => setPayAmount(e.target.value)}
                   className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 pl-10 text-slate-800 font-bold"
                   required
                 />
              </div>
              <p className="text-xs text-slate-400 mt-1 ml-1">Fatura Atual (Fechada): R$ {payAmount ? parseFloat(payAmount).toLocaleString('pt-BR') : '0,00'}</p>
           </div>
           <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Data do Pagamento</label>
              <input type="date" value={payDate} onChange={e => setPayDate(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-800" required />
           </div>
           <div className="pt-4">
              <Button type="submit" fullWidth icon={<Icon name="check_circle" />}>Confirmar Pagamento</Button>
           </div>
        </form>
      </Modal>

      {/* EDIT TRANSACTION MODAL */}
      <Modal isOpen={!!editingTransaction} onClose={() => setEditingTransaction(null)} title="Editar Lançamento">
         {editingTransaction && (
            <form onSubmit={handleSaveTransactionEdit} className="space-y-4">
               <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Descrição</label>
                  <input value={editTxDesc} onChange={e => setEditTxDesc(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3" />
               </div>
               <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Valor</label>
                  <input type="number" step="0.01" value={editTxAmount} onChange={e => setEditTxAmount(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 font-bold" />
               </div>
               <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Data</label>
                  <input type="date" value={editTxDate} onChange={e => setEditTxDate(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3" />
               </div>
               <div className="pt-2 flex gap-2">
                  <Button type="button" variant="ghost" onClick={() => setEditingTransaction(null)} className="flex-1">Cancelar</Button>
                  <Button type="submit" className="flex-1">Salvar</Button>
               </div>
            </form>
         )}
      </Modal>

    </div>
  );
};
