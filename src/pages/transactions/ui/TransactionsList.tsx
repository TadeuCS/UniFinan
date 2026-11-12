
import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '@app/providers/AppProvider';
import { Icon } from '@shared/ui';
import { Modal } from '@shared/ui';
import { Button } from '@shared/ui';
import { SkeletonTransactionList } from '@shared/ui';
import { useTranslation } from 'react-i18next';

export const TransactionsList: React.FC = () => {
    const { transactions, categories, accounts, isTransactionsLoading } = useApp();
    const navigate = useNavigate();
    const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
    const { t } = useTranslation();

    // Search State
    const [searchQuery, setSearchQuery] = useState('');

    // Filter States
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [descriptionFilter, setDescriptionFilter] = useState(''); // Kept for modal, but search bar overrides visual list
    const [statusFilter, setStatusFilter] = useState<'ALL' | 'COMPLETED' | 'PENDING'>('ALL');
    const [categoryFilter, setCategoryFilter] = useState('');
    const [accountFilter, setAccountFilter] = useState('');
    const [minAmount, setMinAmount] = useState('');
    const [maxAmount, setMaxAmount] = useState('');

    const activeFiltersCount = [
        startDate, endDate, descriptionFilter, 
        statusFilter !== 'ALL', categoryFilter, accountFilter, minAmount, maxAmount
    ].filter(Boolean).length;

    const filteredTransactions = useMemo(() => {
        return transactions.filter(t => {
            // 0. Quick Search (Bar)
            if (searchQuery) {
                const query = searchQuery.toLowerCase();
                const matchesDesc = t.description.toLowerCase().includes(query);
                const matchesAmount = t.amount.toString().includes(query); // Simple loose match for amounts
                
                if (!matchesDesc && !matchesAmount) return false;
            }

            // 1. Description (Modal Filter)
            if (descriptionFilter && !t.description.toLowerCase().includes(descriptionFilter.toLowerCase())) return false;
            
            // 2. Date Range
            if (startDate && new Date(t.date) < new Date(startDate)) return false;
            if (endDate && new Date(t.date) > new Date(endDate)) return false;

            // 3. Status (Conciliado)
            if (statusFilter === 'COMPLETED' && t.status !== 'COMPLETED') return false;
            if (statusFilter === 'PENDING' && t.status !== 'PENDING') return false;

            // 4. Category
            if (categoryFilter && t.categoryId !== categoryFilter) return false;

            // 5. Account
            if (accountFilter && t.accountId !== accountFilter) return false;

            // 6. Value Range
            if (minAmount && t.amount < parseFloat(minAmount)) return false;
            if (maxAmount && t.amount > parseFloat(maxAmount)) return false;

            return true;
        }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [transactions, searchQuery, startDate, endDate, descriptionFilter, statusFilter, categoryFilter, accountFilter, minAmount, maxAmount]);

    const clearFilters = () => {
        setStartDate('');
        setEndDate('');
        setDescriptionFilter('');
        setStatusFilter('ALL');
        setCategoryFilter('');
        setAccountFilter('');
        setMinAmount('');
        setMaxAmount('');
        setIsFilterModalOpen(false);
    };

    return (
        <div className="pb-20 animate-fade-in">
            <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-slate-800 dark:text-white">{t('transactions.title')}</h2>
                <button 
                    onClick={() => setIsFilterModalOpen(true)}
                    className={`p-2 rounded-xl transition-all flex items-center gap-2 ${activeFiltersCount > 0 ? 'bg-primary-100 text-primary-700 font-bold' : 'bg-white dark:bg-slate-800 text-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm'}`}
                    aria-label="Filtrar transações"
                >
                    <Icon name="filter_list" size={20} />
                    {activeFiltersCount > 0 && <span className="text-xs">{activeFiltersCount}</span>}
                </button>
            </div>

            {/* Search Bar */}
            <div className="relative mb-4">
                <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                <input 
                    type="text" 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t('common.search')}
                    className="w-full bg-slate-100 dark:bg-slate-800 border-none rounded-xl py-3 pl-10 pr-4 text-slate-700 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-green-500 outline-none"
                />
            </div>

            {/* Active Filters Summary */}
            {activeFiltersCount > 0 && (
                <div className="mb-4 flex flex-wrap gap-2">
                    <span className="text-xs font-bold text-slate-400 uppercase self-center mr-1">{t('transactions.filters')}:</span>
                    {startDate && <span className="text-[10px] bg-slate-100 dark:bg-slate-700 px-2 py-1 rounded text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-600">{t('transactions.date')}</span>}
                    {statusFilter !== 'ALL' && <span className="text-[10px] bg-slate-100 dark:bg-slate-700 px-2 py-1 rounded text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-600">{statusFilter === 'COMPLETED' ? t('transactions.completed') : t('transactions.pending')}</span>}
                    <button onClick={clearFilters} className="text-[10px] text-red-500 font-bold underline ml-auto">{t('common.clear')}</button>
                </div>
            )}

            <div className="space-y-4">
                {isTransactionsLoading ? (
                    <SkeletonTransactionList count={5} />
                ) : filteredTransactions.length > 0 ? (
                    filteredTransactions.map((transaction, index) => {
                        const isPending = transaction.status === 'PENDING';
                        const isCredit = !!transaction.creditCardId;
                        return (
                        <div 
                            key={transaction.id} 
                            onClick={() => navigate(`/edit-transaction/${transaction.id}`)}
                            className={`p-4 rounded-2xl flex justify-between items-center border shadow-sm cursor-pointer transition-all active:scale-98 animate-slide-in-up ${
                            isPending ? 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 opacity-80' : 'bg-white dark:bg-slate-800 border-slate-50 dark:border-slate-700'
                            }`}
                            style={{ animationDelay: `${index * 50}ms` }}
                        >
                            <div className="flex items-center gap-3">
                                <div className={`w-2 h-10 rounded-full ${
                                    isPending ? 'bg-slate-300 dark:bg-slate-600' : (transaction.type === 'INCOME' ? 'bg-emerald-500' : (isCredit ? 'bg-indigo-500' : 'bg-red-500'))
                                }`} />
                                <div className="flex flex-col">
                                    <span className={`font-medium ${isPending ? 'text-slate-800 dark:text-slate-200' : 'text-slate-800 dark:text-white'}`}>{transaction.description}</span>
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs text-slate-400">{new Date(transaction.date).toLocaleDateString()}</span>
                                        {isPending && <span className="text-[10px] font-bold bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 px-1.5 rounded">{t('transactions.pending')}</span>}
                                        {isCredit && <span className="text-[10px] font-bold bg-indigo-100 dark:bg-indigo-900/30 text-indigo-900 dark:text-indigo-200 px-1.5 rounded">Crédito</span>}
                                    </div>
                                </div>
                            </div>
                            <span className={`font-bold ${isPending ? 'text-slate-800 dark:text-slate-200' : (transaction.type === 'INCOME' ? 'text-emerald-900 dark:text-emerald-200' : 'text-red-900 dark:text-red-200')}`}>
                                {transaction.type === 'INCOME' ? '+' : '-'} R$ {transaction.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                            </span>
                        </div>
                        );
                    })
                ) : (
                    <div className="text-center py-12 text-slate-400 dark:text-slate-400">
                        <Icon name="search_off" size={48} className="mx-auto mb-2 opacity-50" />
                        <p>{t('transactions.noTransactions')}</p>
                        {searchQuery && <p className="text-xs mt-1">Busca: "{searchQuery}"</p>}
                    </div>
                )}
            </div>

            {/* FILTER MODAL */}
            <Modal isOpen={isFilterModalOpen} onClose={() => setIsFilterModalOpen(false)} title={t('transactions.filters')}>
                <div className="space-y-4">
                    {/* Periodo */}
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-bold text-slate-800 uppercase mb-1">De</label>
                            <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2 text-sm text-slate-700 dark:text-white" />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-800 uppercase mb-1">Até</label>
                            <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2 text-sm text-slate-700 dark:text-white" />
                        </div>
                    </div>

                    {/* Descrição */}
                    <div>
                        <label className="block text-xs font-bold text-slate-800 uppercase mb-1">{t('transactions.description')}</label>
                        <input type="text" value={descriptionFilter} onChange={e => setDescriptionFilter(e.target.value)} placeholder={t('common.search')} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2 text-sm text-slate-700 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500" />
                    </div>

                    {/* Status & Categoria */}
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-bold text-slate-800 uppercase mb-1">{t('transactions.status')}</label>
                            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value as any)} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2 text-sm text-slate-700 dark:text-white">
                                <option value="ALL">Todos</option>
                                <option value="COMPLETED">{t('transactions.completed')}</option>
                                <option value="PENDING">{t('transactions.pending')}</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-800 uppercase mb-1">{t('transactions.category')}</label>
                            <select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2 text-sm text-slate-700 dark:text-white">
                                <option value="">Todas</option>
                                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                            </select>
                        </div>
                    </div>

                    {/* Conta */}
                    <div>
                        <label className="block text-xs font-bold text-slate-800 uppercase mb-1">{t('transactions.account')}</label>
                        <select value={accountFilter} onChange={e => setAccountFilter(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2 text-sm text-slate-700 dark:text-white">
                            <option value="">Todas as Contas</option>
                            {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                        </select>
                    </div>

                    {/* Valor Range */}
                    <div>
                        <label className="block text-xs font-bold text-slate-800 uppercase mb-1">{t('transactions.valueRange')}</label>
                        <div className="flex items-center gap-2">
                            <input type="number" placeholder="Mín" value={minAmount} onChange={e => setMinAmount(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2 text-sm text-slate-700 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500" />
                            <span className="text-slate-400">-</span>
                            <input type="number" placeholder="Máx" value={maxAmount} onChange={e => setMaxAmount(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2 text-sm text-slate-700 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500" />
                        </div>
                    </div>

                    <div className="pt-2 flex gap-3">
                        <Button variant="ghost" fullWidth onClick={clearFilters}>{t('common.clear')}</Button>
                        <Button fullWidth onClick={() => setIsFilterModalOpen(false)}>{t('common.apply')}</Button>
                    </div>
                </div>
            </Modal>
        </div>
    )
}
