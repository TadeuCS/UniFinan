import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useApp } from '@app/providers/AppProvider';
import { Button } from '@shared/ui';
import { Icon } from '@shared/ui';
import { Account, Transaction } from '@shared/types';
import { BANK_PROVIDERS } from '@shared/config';

export const AccountForm: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { addAccount, updateAccount, removeAccount, accounts, transactions } = useApp();
  
  const [name, setName] = useState('');
  const [balance, setBalance] = useState('');
  const [type, setType] = useState<Account['type']>('CHECKING');
  const [bankProvider, setBankProvider] = useState<string | undefined>(undefined);
  const [showEditForm, setShowEditForm] = useState(!id); // Hide form by default if viewing existing account
  const [searchTerm, setSearchTerm] = useState('');

  // Load existing data if editing
  useEffect(() => {
    if (id) {
      const existingAccount = accounts.find(acc => acc.id === id);
      if (existingAccount) {
        setName(existingAccount.name);
        setBalance(existingAccount.balance.toString());
        setType(existingAccount.type);
        setBankProvider(existingAccount.bankProvider);
      } else {
        navigate('/');
      }
    }
  }, [id, accounts, navigate]);

  useEffect(() => {
    if (type === 'CASH') {
      setBankProvider(undefined);
    }
  }, [type]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !balance) return;

    if (id) {
      updateAccount({
        id,
        name,
        balance: parseFloat(balance),
        type,
        bankProvider
      });
      setShowEditForm(false);
    } else {
      addAccount({
        name,
        balance: parseFloat(balance),
        type,
        bankProvider
      });
      navigate('/');
    }
  };

  const handleDelete = () => {
      if (!id) return;
      if (window.confirm("Tem certeza que deseja excluir esta conta? \n\nAtenção: Todas as transações vinculadas a ela também serão apagadas permanentemente.")) {
          removeAccount(id);
          navigate('/accounts');
      }
  };

  const handleBankSelect = (bankId: string, bankName: string) => {
    setBankProvider(bankId);
    const isGenericOrEmpty = !name || BANK_PROVIDERS.some(b => b.name === name);
    if (!id && isGenericOrEmpty) {
      setName(bankName);
    }
  };

  const accountTypes: { value: Account['type']; label: string; icon: string; description: string }[] = [
    { value: 'CHECKING', label: 'Conta Corrente', icon: 'credit_card', description: 'Dia a dia' },
    { value: 'SAVINGS', label: 'Poupança', icon: 'savings', description: 'Reservas' },
    { value: 'INVESTMENT', label: 'Investimentos', icon: 'trending_up', description: 'Longo prazo' },
    { value: 'CASH', label: 'Dinheiro', icon: 'wallet', description: 'Carteira' },
  ];

  // --- STATEMENT LOGIC ---
  const accountHistory = useMemo(() => {
    if (!id) return [];
    let filtered = transactions.filter(t => t.accountId === id);
    
    if (searchTerm) {
        const query = searchTerm.toLowerCase();
        filtered = filtered.filter(t => 
            t.description.toLowerCase().includes(query) || 
            t.amount.toString().includes(query)
        );
    }

    return filtered.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [id, transactions, searchTerm]);

  const groupedHistory = useMemo(() => {
    const groups: Record<string, Transaction[]> = {};
    const today = new Date().toISOString().split('T')[0];
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

    accountHistory.forEach(t => {
        const dateKey = t.date.split('T')[0];
        if (!groups[dateKey]) groups[dateKey] = [];
        groups[dateKey].push(t);
    });

    return Object.entries(groups).map(([date, txs]) => {
        let label = new Date(date + 'T12:00:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' });
        if (date === today) label = 'Hoje';
        if (date === yesterday) label = 'Ontem';
        return { date, label, txs };
    });
  }, [accountHistory]);

  const getTransactionStyle = (t: Transaction) => {
      const isRefund = t.description.toLowerCase().includes('estorno') || 
                       t.description.toLowerCase().includes('reembolso') || 
                       t.description.toLowerCase().includes('cancelamento');

      if (isRefund) {
          return {
              icon: 'replay',
              colorClass: 'text-amber-600 dark:text-amber-400',
              bgClass: 'bg-amber-100 dark:bg-amber-900/30',
              label: 'Estorno/Cancelamento',
              sign: '+'
          };
      }

      if (t.type === 'INCOME') {
          return {
              icon: 'arrow_downward',
              colorClass: 'text-emerald-600 dark:text-emerald-400',
              bgClass: 'bg-emerald-100 dark:bg-emerald-900/30',
              label: 'Crédito',
              sign: '+'
          };
      }

      if (t.type === 'EXPENSE') {
          return {
              icon: 'arrow_upward',
              colorClass: 'text-slate-900 dark:text-white',
              bgClass: 'bg-slate-100 dark:bg-slate-700',
              label: 'Débito',
              sign: '-'
          };
      }

      return {
          icon: 'sync_alt',
          colorClass: 'text-blue-600 dark:text-blue-400',
          bgClass: 'bg-blue-100 dark:bg-blue-900/30',
          label: 'Transferência',
          sign: ''
      };
  };

  return (
    <div className="pb-20 animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
            <button onClick={() => navigate('/')} className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
              <Icon name="arrow_back" className="text-slate-600 dark:text-slate-300" />
            </button>
            <h2 className="text-xl font-bold text-slate-800 dark:text-white">{id ? name : 'Nova Conta'}</h2>
        </div>
        {id && (
            <button 
                onClick={() => setShowEditForm(!showEditForm)} 
                className={`p-2 rounded-xl transition-colors ${showEditForm ? 'bg-slate-200 text-slate-800' : 'bg-slate-50 text-slate-500 hover:text-slate-800'}`}
            >
                <Icon name={showEditForm ? "close" : "edit"} size={20} />
            </button>
        )}
      </div>

      {/* --- FORM SECTION (Collapsible if ID exists) --- */}
      {showEditForm && (
        <form onSubmit={handleSubmit} className="space-y-6 bg-white dark:bg-slate-800 p-6 rounded-3xl border border-slate-100 dark:border-slate-700 shadow-sm mb-8 animate-slide-down">
            {/* ... Form fields remain same, just wrapped ... */}
            <div>
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-3 pl-2">Tipo de Conta</label>
            <div className="grid grid-cols-2 gap-3">
                {accountTypes.map((accType) => (
                <button
                    key={accType.value}
                    type="button"
                    onClick={() => setType(accType.value)}
                    className={`relative p-4 rounded-2xl flex flex-col items-center justify-center gap-2 border-2 transition-all duration-200 ${
                    type === accType.value 
                        ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 shadow-lg shadow-primary-500/10 scale-[1.02]' 
                        : 'border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-400 hover:border-slate-200 dark:hover:border-slate-600'
                    }`}
                >
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors mb-1 ${
                        type === accType.value ? 'bg-primary-100 text-primary-600' : 'bg-slate-50 dark:bg-slate-700 text-slate-300'
                    }`}>
                        <Icon name={accType.icon} size={28} filled={type === accType.value} />
                    </div>
                    <div className="text-center">
                        <span className={`block text-sm font-bold ${type === accType.value ? 'text-primary-900 dark:text-primary-300' : 'text-slate-600 dark:text-slate-400'}`}>{accType.label}</span>
                        <span className="text-xs opacity-70 font-medium">{accType.description}</span>
                    </div>

                    {type === accType.value && (
                        <div className="absolute top-3 right-3 text-primary-500 animate-scale-in">
                            <Icon name="check_circle" size={20} filled />
                        </div>
                    )}
                </button>
                ))}
            </div>
            </div>

            {type !== 'CASH' && (
            <div className="animate-fade-in">
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-3 pl-2">Selecione o Banco</label>
                <div className="grid grid-cols-3 gap-3">
                {BANK_PROVIDERS.map(bank => (
                    <button
                    key={bank.id}
                    type="button"
                    onClick={() => handleBankSelect(bank.id, bank.name)}
                    className={`flex flex-col items-center gap-2 p-3 rounded-2xl border-2 transition-all ${
                        bankProvider === bank.id 
                        ? 'border-slate-800 dark:border-white bg-slate-50 dark:bg-slate-700 opacity-100 shadow-sm'
                        : 'border-transparent hover:bg-slate-50 dark:hover:bg-slate-700 opacity-60 hover:opacity-100'
                    }`}
                    >
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-xl shadow-sm ${bank.color} ${bankProvider === bank.id ? 'ring-2 ring-offset-2 ring-slate-800 dark:ring-slate-300' : ''}`}>
                        {bank.letter}
                    </div>
                    <span className={`text-xs font-bold text-center leading-tight ${bankProvider === bank.id ? 'text-slate-800 dark:text-white' : 'text-slate-500 dark:text-slate-400'}`}>{bank.name}</span>
                    </button>
                ))}
                </div>
            </div>
            )}

            <div>
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-2 pl-2">Nome Personalizado</label>
            <input 
                type="text" 
                value={name}
                onChange={e => setName(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-2xl py-4 px-4 text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all placeholder:text-slate-300"
                placeholder="Ex: Nubank Salário, Itaú Poupança..."
                required
            />
            </div>

            <div>
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-2 pl-2">Saldo Atual</label>
            <div className="relative group">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold group-focus-within:text-primary-500 transition-colors">R$</span>
                <input 
                type="number" 
                step="0.01"
                value={balance}
                onChange={e => setBalance(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-2xl py-4 pl-12 pr-4 text-xl font-bold text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all placeholder:text-slate-300"
                placeholder="0,00"
                required
                />
            </div>
            </div>

            <div className="flex flex-col gap-3 mt-8">
                <Button type="submit" fullWidth className="bg-slate-900 text-white shadow-xl shadow-slate-900/20 active:scale-95 transition-transform dark:bg-primary-600">
                    {id ? 'Salvar Alterações' : 'Cadastrar Conta'}
                </Button>
                
                {id && (
                    <Button 
                        type="button" 
                        variant="ghost" 
                        fullWidth 
                        onClick={handleDelete} 
                        className="text-red-500 hover:bg-red-50 hover:text-red-600 dark:text-red-400 dark:hover:bg-red-900/20"
                    >
                        <Icon name="delete" size={20} /> Excluir Conta
                    </Button>
                )}
            </div>
        </form>
      )}

      {/* --- STATEMENT / EXTRACT SECTION --- */}
      {id && (
        <div className="animate-fade-in">
           {!showEditForm && (
               <div className="mb-6 p-6 bg-slate-900 dark:bg-slate-800 rounded-3xl text-white shadow-lg shadow-slate-900/20 relative overflow-hidden">
                   <div className="relative z-10">
                       <p className="text-slate-400 text-xs font-bold uppercase mb-1">Saldo Disponível</p>
                       <h1 className="text-3xl font-bold">R$ {parseFloat(balance).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</h1>
                       <div className="flex gap-4 mt-6">
                           <button className="flex items-center gap-2 bg-white/10 hover:bg-white/20 transition-colors px-4 py-2 rounded-xl text-sm font-bold backdrop-blur-sm">
                               <Icon name="add" size={18} /> Depositar
                           </button>
                           <button className="flex items-center gap-2 bg-white/10 hover:bg-white/20 transition-colors px-4 py-2 rounded-xl text-sm font-bold backdrop-blur-sm">
                               <Icon name="arrow_forward" size={18} /> Transferir
                           </button>
                       </div>
                   </div>
                   <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none"></div>
               </div>
           )}

           <div className="flex items-center justify-between gap-2 mb-4 px-2">
              <div className="flex items-center gap-2">
                 <Icon name="history_edu" className="text-slate-400" />
                 <h3 className="font-bold text-slate-700 dark:text-white">Extrato</h3>
              </div>
           </div>

           {/* Search Input for Account Statement */}
           <div className="relative mb-6">
               <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
               <input 
                   type="text" 
                   value={searchTerm}
                   onChange={(e) => setSearchTerm(e.target.value)}
                   placeholder="Buscar nesta conta..." 
                   className="w-full bg-slate-100 dark:bg-slate-800 border-none rounded-xl py-3 pl-10 pr-4 text-slate-700 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-primary-500 outline-none"
               />
           </div>
           
           {accountHistory.length > 0 ? (
             <div className="space-y-6">
                {groupedHistory.map(group => (
                    <div key={group.date}>
                        <div className="sticky top-16 bg-slate-50/95 dark:bg-slate-900/95 backdrop-blur-sm z-20 py-2 px-2 mb-2 border-b border-slate-200 dark:border-slate-800">
                             <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">{group.label}</p>
                        </div>
                        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm overflow-hidden">
                            {group.txs.map((t, idx) => {
                                const style = getTransactionStyle(t);
                                return (
                                    <div key={t.id} className={`p-4 flex justify-between items-center ${idx < group.txs.length - 1 ? 'border-b border-slate-50 dark:border-slate-700' : ''}`}>
                                        <div className="flex items-center gap-3">
                                            <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${style.bgClass} ${style.colorClass}`}>
                                                <Icon name={style.icon} size={20} />
                                            </div>
                                            <div className="flex flex-col">
                                                <span className={`font-bold text-sm ${t.status === 'PENDING' ? 'text-slate-500 italic' : 'text-slate-800 dark:text-white'} ${style.icon === 'replay' ? 'line-through opacity-70' : ''}`}>
                                                    {t.description}
                                                </span>
                                                <div className="flex items-center gap-2">
                                                    <span className="text-[10px] bg-slate-100 dark:bg-slate-700 px-1.5 py-0.5 rounded text-slate-500 dark:text-slate-400 font-medium">
                                                        {new Date(t.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                                    </span>
                                                    {t.status === 'PENDING' && <span className="text-[10px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded font-bold">Agendado</span>}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <span className={`font-bold block ${style.colorClass}`}>
                                                {style.sign} R$ {t.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                            </span>
                                            <span className="text-[10px] text-slate-400 font-medium">{style.label}</span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                ))}
             </div>
           ) : (
             <div className="text-center py-12 bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700 border-dashed">
                <Icon name="search_off" className="text-slate-300 mx-auto mb-2" size={40} />
                <p className="text-slate-500 font-medium">{searchTerm ? 'Nenhuma transação encontrada para a busca.' : 'Nenhuma movimentação nesta conta.'}</p>
             </div>
           )}
        </div>
      )}
    </div>
  );
};