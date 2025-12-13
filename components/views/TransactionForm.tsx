
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { Modal } from '../ui/Modal';
import { RecurrenceFrequency, TransactionType, TransactionOptions } from '../../types';
import { analyzeReceiptImage } from '../../services/geminiService';

// Predefined assets
const AVAILABLE_ICONS = ['restaurant', 'home', 'directions_car', 'attractions', 'payments', 'trending_up', 'shopping_bag', 'medical_services', 'school', 'pets', 'fitness_center', 'work', 'savings', 'flight', 'build', 'child_care', 'local_bar', 'movie', 'sports_esports', 'wifi', 'local_grocery_store', 'coffee'];
const AVAILABLE_COLORS = [
  { name: 'Laranja', class: 'bg-orange-100 text-orange-600' },
  { name: 'Azul', class: 'bg-blue-100 text-blue-600' },
  { name: 'Verde', class: 'bg-emerald-100 text-emerald-600' },
  { name: 'Roxo', class: 'bg-purple-100 text-purple-600' },
  { name: 'Rosa', class: 'bg-pink-100 text-pink-600' },
  { name: 'Cinza', class: 'bg-zinc-100 text-zinc-600' },
];

export const TransactionForm: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>(); 
  const [searchParams] = useSearchParams();
  const { addTransaction, updateTransaction, addTransfer, addCategory, categories, accounts, creditCards, transactions, settings } = useApp();
  
  const [type, setType] = useState<TransactionType>('EXPENSE');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [isCompleted, setIsCompleted] = useState(true); 
  
  const [paymentMethod, setPaymentMethod] = useState<'ACCOUNT' | 'CREDIT_CARD'>('ACCOUNT');
  const [accountId, setAccountId] = useState(accounts[0]?.id || '');
  const [creditCardId, setCreditCardId] = useState(creditCards?.[0]?.id || '');
  const [toAccountId, setToAccountId] = useState(accounts.length > 1 ? accounts[1].id : '');
  
  // Advanced Options Toggle
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Recurrence
  const [isRecurringMode, setIsRecurringMode] = useState(false);
  const [recurrenceType, setRecurrenceType] = useState<'RECURRING' | 'INSTALLMENT'>('INSTALLMENT');
  const [frequency, setFrequency] = useState<RecurrenceFrequency>('MONTHLY');
  const [occurrences, setOccurrences] = useState(2); 

  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  
  // AI Scan
  const [isScanning, setIsScanning] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- Initialization ---
  useEffect(() => {
    // Check URL params for quick actions
    const urlType = searchParams.get('type');
    const urlScan = searchParams.get('scan');

    if (urlType) setType(urlType as TransactionType);
    if (urlScan === 'true') fileInputRef.current?.click();

    // Edit Mode
    if (id) {
      const tx = transactions.find(t => t.id === id);
      if (tx) {
        setAmount(tx.amount.toString());
        setDescription(tx.description);
        setDate(new Date(tx.date).toISOString().split('T')[0]);
        setType(tx.type);
        setCategoryId(tx.categoryId);
        setIsCompleted(tx.status === 'COMPLETED');

        if (tx.creditCardId) {
          setPaymentMethod('CREDIT_CARD');
          setCreditCardId(tx.creditCardId);
          setType('EXPENSE');
        } else {
          setPaymentMethod('ACCOUNT');
          setAccountId(tx.accountId);
        }
      }
    }
  }, [id, searchParams, transactions]);

  // Ensure credit card forces expense type
  useEffect(() => {
    if (paymentMethod === 'CREDIT_CARD') setType('EXPENSE');
  }, [paymentMethod]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      setIsScanning(true);
      const reader = new FileReader();
      reader.onloadend = async () => {
          const base64 = (reader.result as string).split(',')[1];
          const result = await analyzeReceiptImage(base64);
          if (result) {
             if (result.amount) setAmount(result.amount.toString());
             if (result.date) setDate(result.date);
             if (result.description) setDescription(result.description);
             if (result.categoryGuess) {
                 const cat = categories.find(c => c.name.toLowerCase().includes(result.categoryGuess.toLowerCase()));
                 if (cat) setCategoryId(cat.id);
             }
          } else {
             alert('Não foi possível ler a nota.');
          }
          setIsScanning(false);
      };
      reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount) return;

    const valAmount = parseFloat(amount);
    const formattedDate = new Date(date).toISOString();
    const isCredit = paymentMethod === 'CREDIT_CARD';
    const finalAccountId = isCredit ? (creditCards.find(c => c.id === creditCardId)?.linkedAccountId || '') : accountId;

    const transactionData = {
        description: description || (type === 'INCOME' ? 'Receita' : 'Despesa'),
        amount: valAmount,
        date: formattedDate,
        categoryId,
        accountId: finalAccountId,
        creditCardId: isCredit ? creditCardId : undefined,
        status: isCompleted ? 'COMPLETED' : 'PENDING'
    };

    if (id) {
      const txToUpdate = transactions.find(t => t.id === id);
      if (txToUpdate) updateTransaction({ ...txToUpdate, ...transactionData as any });
    } else {
      const transactionOptions: TransactionOptions = {
        recurrence: isRecurringMode ? {
          enabled: true, type: recurrenceType, frequency,
          occurrences: recurrenceType === 'INSTALLMENT' ? occurrences : undefined,
          isInfinite: recurrenceType === 'RECURRING',
        } : undefined,
        initialStatus: isCompleted ? 'COMPLETED' : 'PENDING'
      };

      if (type === 'TRANSFER') {
        addTransfer(accountId, toAccountId, valAmount, description, formattedDate, transactionOptions);
      } else {
        addTransaction({ ...transactionData, type } as any, transactionOptions);
      }
    }
    navigate('/');
  };

  // Helper styles
  const getHeaderColor = () => {
      if (type === 'EXPENSE') return 'bg-red-500';
      if (type === 'INCOME') return 'bg-emerald-500';
      return 'bg-blue-500';
  };

  return (
    <div className="pb-32 bg-white dark:bg-slate-950 min-h-screen flex flex-col">
      {/* --- HERO HEADER (Amount) --- */}
      <div className={`${getHeaderColor()} text-white p-6 pb-12 rounded-b-[2.5rem] shadow-lg relative transition-colors duration-300`}>
          <div className="flex justify-between items-center mb-6">
              <button onClick={() => navigate(-1)} className="p-2 bg-white/20 rounded-full hover:bg-white/30 backdrop-blur-sm transition-colors">
                  <Icon name="arrow_back" size={24} />
              </button>
              
              <div className="flex bg-black/20 p-1 rounded-xl backdrop-blur-sm">
                  {(['EXPENSE', 'INCOME', 'TRANSFER'] as const).map(t => (
                      <button 
                        key={t} 
                        onClick={() => setType(t)}
                        disabled={paymentMethod === 'CREDIT_CARD' && t !== 'EXPENSE'}
                        className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${type === t ? 'bg-white text-slate-800 shadow-sm' : 'text-white/70 hover:text-white'}`}
                      >
                          {t === 'EXPENSE' ? 'Despesa' : t === 'INCOME' ? 'Receita' : 'Transf.'}
                      </button>
                  ))}
              </div>

              <button onClick={() => fileInputRef.current?.click()} className="p-2 bg-white/20 rounded-full hover:bg-white/30 backdrop-blur-sm transition-colors">
                  <Icon name={isScanning ? "hourglass_empty" : "qr_code_scanner"} size={24} />
              </button>
              <input ref={fileInputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFileChange} />
          </div>

          <div className="flex flex-col items-center justify-center mt-2">
              <p className="text-white/80 text-sm font-medium mb-1">Valor da Transação</p>
              <div className="relative flex items-center justify-center w-full">
                  <span className="text-3xl font-bold text-white/60 mr-2">R$</span>
                  <input 
                      type="number" 
                      value={amount}
                      onChange={e => setAmount(e.target.value)}
                      placeholder="0,00"
                      autoFocus
                      className="bg-transparent text-center text-5xl font-bold text-white placeholder:text-white/40 focus:outline-none w-full max-w-[280px]"
                  />
              </div>
          </div>
      </div>

      {/* --- FORM BODY --- */}
      <form onSubmit={handleSubmit} className="flex-1 -mt-8 px-4 relative z-10 space-y-6">
          
          {/* Main Card */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-xl shadow-slate-200/50 dark:shadow-black/40 border border-slate-100 dark:border-slate-800 space-y-6">
              
              {/* Description */}
              <div className="flex items-center gap-4 border-b border-slate-100 dark:border-slate-800 pb-2">
                  <div className="p-3 bg-slate-100 dark:bg-slate-800 rounded-xl text-slate-500">
                      <Icon name="edit" size={24} />
                  </div>
                  <div className="flex-1">
                      <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Descrição</label>
                      <input 
                          value={description}
                          onChange={e => setDescription(e.target.value)}
                          placeholder={type === 'EXPENSE' ? 'Ex: Mercado, Uber...' : 'Ex: Salário, Venda...'}
                          className="w-full bg-transparent text-lg font-bold text-slate-800 dark:text-white placeholder:text-slate-300 focus:outline-none"
                      />
                  </div>
              </div>

              {/* Category Scroller */}
              {type !== 'TRANSFER' && (
                  <div>
                      <label className="block text-xs font-bold text-slate-400 uppercase mb-3">Categoria</label>
                      <div className="flex gap-4 overflow-x-auto pb-4 -mx-2 px-2 no-scrollbar snap-x">
                          {categories.filter(c => c.type === type).map(cat => (
                              <button 
                                  key={cat.id} 
                                  type="button" 
                                  onClick={() => setCategoryId(cat.id)}
                                  className={`flex flex-col items-center gap-2 min-w-[72px] snap-start group transition-all`}
                              >
                                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all shadow-sm ${categoryId === cat.id ? 'bg-slate-800 dark:bg-white text-white dark:text-slate-900 scale-110 shadow-md' : 'bg-slate-50 dark:bg-slate-800 text-slate-400 dark:text-slate-500 group-hover:bg-slate-100 dark:group-hover:bg-slate-700'}`}>
                                      <Icon name={cat.icon} size={26} />
                                  </div>
                                  <span className={`text-[10px] font-bold truncate w-full text-center ${categoryId === cat.id ? 'text-slate-800 dark:text-white' : 'text-slate-400'}`}>
                                      {cat.name}
                                  </span>
                              </button>
                          ))}
                          <button 
                              type="button"
                              onClick={() => setIsCategoryModalOpen(true)} 
                              className="flex flex-col items-center gap-2 min-w-[72px] snap-start group"
                          >
                              <div className="w-14 h-14 rounded-2xl flex items-center justify-center bg-slate-50 dark:bg-slate-800 text-slate-400 border-2 border-dashed border-slate-200 dark:border-slate-700">
                                  <Icon name="add" size={26} />
                              </div>
                              <span className="text-[10px] font-bold text-slate-400">Nova</span>
                          </button>
                      </div>
                  </div>
              )}

              {/* Date & Account Row */}
              <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-400 uppercase">Data</label>
                      <input 
                          type="date" 
                          value={date} 
                          onChange={e => setDate(e.target.value)}
                          className="w-full bg-slate-50 dark:bg-slate-800 rounded-xl p-3 text-sm font-bold text-slate-700 dark:text-white outline-none focus:ring-2 focus:ring-slate-200 dark:focus:ring-slate-700"
                      />
                  </div>
                  
                  {type !== 'TRANSFER' && (
                      <div className="space-y-1">
                          <label className="block text-xs font-bold text-slate-400 uppercase">Conta / Cartão</label>
                          <div className="relative">
                              <select 
                                  value={paymentMethod === 'CREDIT_CARD' ? creditCardId : accountId} 
                                  onChange={e => {
                                      const val = e.target.value;
                                      const isCard = creditCards.some(c => c.id === val);
                                      if (isCard) {
                                          setPaymentMethod('CREDIT_CARD');
                                          setCreditCardId(val);
                                      } else {
                                          setPaymentMethod('ACCOUNT');
                                          setAccountId(val);
                                      }
                                  }}
                                  className="w-full bg-slate-50 dark:bg-slate-800 rounded-xl p-3 text-sm font-bold text-slate-700 dark:text-white outline-none focus:ring-2 focus:ring-slate-200 dark:focus:ring-slate-700 appearance-none"
                              >
                                  <optgroup label="Contas">
                                      {accounts.map(acc => <option key={acc.id} value={acc.id}>{acc.name}</option>)}
                                  </optgroup>
                                  {creditCards.length > 0 && (
                                      <optgroup label="Cartões de Crédito">
                                          {creditCards.map(cc => <option key={cc.id} value={cc.id}>💳 {cc.name}</option>)}
                                      </optgroup>
                                  )}
                              </select>
                              <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                                  <Icon name="expand_more" size={18} />
                              </div>
                          </div>
                      </div>
                  )}
              </div>

              {/* Status Switch */}
              {paymentMethod === 'ACCOUNT' && type !== 'TRANSFER' && (
                  <div 
                      onClick={() => setIsCompleted(!isCompleted)}
                      className={`flex items-center justify-between p-3 rounded-xl cursor-pointer transition-colors ${isCompleted ? 'bg-emerald-50 dark:bg-emerald-900/20' : 'bg-slate-50 dark:bg-slate-800'}`}
                  >
                      <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${isCompleted ? 'bg-emerald-500 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-400'}`}>
                              <Icon name="check" size={16} />
                          </div>
                          <div>
                              <p className={`text-sm font-bold ${isCompleted ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-600 dark:text-slate-400'}`}>
                                  {isCompleted ? 'Efetivado' : 'Pendente (Agendado)'}
                              </p>
                          </div>
                      </div>
                      <div className={`w-10 h-6 rounded-full p-1 transition-colors ${isCompleted ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'}`}>
                          <div className={`w-4 h-4 bg-white rounded-full shadow-sm transform transition-transform ${isCompleted ? 'translate-x-4' : ''}`} />
                      </div>
                  </div>
              )}
          </div>

          {/* Advanced Options Toggle */}
          <div className="flex justify-center">
              <button 
                  type="button"
                  onClick={() => setShowAdvanced(!showAdvanced)}
                  className="text-xs font-bold text-slate-400 flex items-center gap-1 hover:text-slate-600 transition-colors"
              >
                  {showAdvanced ? 'Menos Opções' : 'Mais Opções (Repetição, Parcelamento)'}
                  <Icon name={showAdvanced ? "expand_less" : "expand_more"} size={16} />
              </button>
          </div>

          {/* Advanced Section */}
          {showAdvanced && (
              <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800 animate-slide-down">
                  <div className="flex items-center justify-between mb-4">
                      <span className="text-sm font-bold text-slate-700 dark:text-white">Repetir Lançamento?</span>
                      <div onClick={() => setIsRecurringMode(!isRecurringMode)} className={`w-12 h-7 rounded-full p-1 cursor-pointer transition-colors ${isRecurringMode ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-600'}`}>
                          <div className={`w-5 h-5 bg-white rounded-full shadow-sm transform transition-transform ${isRecurringMode ? 'translate-x-5' : ''}`} />
                      </div>
                  </div>

                  {isRecurringMode && (
                      <div className="space-y-4">
                          <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                              <button type="button" onClick={() => setRecurrenceType('INSTALLMENT')} className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${recurrenceType === 'INSTALLMENT' ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-800 dark:text-white' : 'text-slate-500'}`}>Parcelado (x Vezes)</button>
                              <button type="button" onClick={() => setRecurrenceType('RECURRING')} className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${recurrenceType === 'RECURRING' ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-800 dark:text-white' : 'text-slate-500'}`}>Fixo (Assinatura)</button>
                          </div>
                          
                          {recurrenceType === 'INSTALLMENT' && (
                              <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                                  <button type="button" onClick={() => setOccurrences(Math.max(2, occurrences - 1))} className="w-8 h-8 bg-white dark:bg-slate-700 rounded-lg shadow-sm flex items-center justify-center text-slate-600 dark:text-white"><Icon name="remove" size={16}/></button>
                                  <span className="font-bold text-slate-800 dark:text-white">{occurrences} Parcelas</span>
                                  <button type="button" onClick={() => setOccurrences(Math.min(60, occurrences + 1))} className="w-8 h-8 bg-white dark:bg-slate-700 rounded-lg shadow-sm flex items-center justify-center text-slate-600 dark:text-white"><Icon name="add" size={16}/></button>
                              </div>
                          )}

                          {recurrenceType === 'RECURRING' && (
                              <div className="grid grid-cols-2 gap-2">
                                  {(['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'] as const).map((freq) => (
                                      <button
                                          key={freq}
                                          type="button"
                                          onClick={() => setFrequency(freq)}
                                          className={`py-2 text-xs font-bold rounded-xl border transition-all ${
                                              frequency === freq 
                                              ? 'bg-indigo-50 border-indigo-200 text-indigo-700 dark:bg-indigo-900/30 dark:border-indigo-700 dark:text-indigo-300' 
                                              : 'bg-slate-50 border-slate-100 text-slate-500 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-400'
                                          }`}
                                      >
                                          {freq === 'DAILY' ? 'Diário' : freq === 'WEEKLY' ? 'Semanal' : freq === 'MONTHLY' ? 'Mensal' : 'Anual'}
                                      </button>
                                  ))}
                              </div>
                          )}
                      </div>
                  )}
              </div>
          )}

          <div className="pt-4">
              <Button type="submit" fullWidth className="h-14 text-lg bg-slate-900 text-white shadow-xl shadow-slate-900/20 active:scale-95 dark:bg-white dark:text-slate-900">
                  Confirmar {type === 'INCOME' ? 'Receita' : 'Despesa'}
              </Button>
          </div>
      </form>

      {/* Quick Category Add Modal */}
      <Modal isOpen={isCategoryModalOpen} onClose={() => setIsCategoryModalOpen(false)} title="Nova Categoria">
          <div className="space-y-4">
              <input 
                  value={newCatName} 
                  onChange={e => setNewCatName(e.target.value)} 
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3" 
                  placeholder="Nome da Categoria" 
                  autoFocus
              />
              <Button onClick={() => { 
                  if(newCatName) { 
                      addCategory({ name: newCatName, icon: 'category', color: 'bg-slate-100 text-slate-600', type: type as any });
                      setIsCategoryModalOpen(false); 
                      setNewCatName('');
                  } 
              }} fullWidth>Criar</Button>
          </div>
      </Modal>
    </div>
  );
};
