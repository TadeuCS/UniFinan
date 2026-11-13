import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '@app/providers/AppProvider';
import { Badge, Button, DateNavigator, EmptyState, Icon, Input, Modal, Select, SkeletonTransactionList } from '@shared/ui';
import { useMoney } from '@shared/hooks';
import { dayOf, parseLocalDate, toLocalISODate } from '@shared/lib/date';
import { isInvoiceBill, isInvoiceSettlement } from '@shared/lib/finance';
import { useTranslation } from 'react-i18next';
import type { Transaction } from '@shared/types';

type KindFilter = 'ALL' | 'INCOME' | 'EXPENSE' | 'PENDING';

const KIND_LABEL: Record<KindFilter, string> = { ALL: 'Todas', INCOME: 'Entradas', EXPENSE: 'Saídas', PENDING: 'Pendentes' };

const dayLabel = (key: string): string => {
    const today = toLocalISODate();
    const d = parseLocalDate(key);
    const y = new Date();
    y.setDate(y.getDate() - 1);
    const short = d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '');
    if (key === today) return `Hoje, ${short}`;
    if (key === toLocalISODate(y)) return `Ontem, ${short}`;
    const wd = d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
    return `${wd.charAt(0).toUpperCase()}${wd.slice(1)}, ${short}`;
};

export const TransactionsList: React.FC = () => {
    const { transactions, categories, accounts, creditCards, isTransactionsLoading } = useApp();
    const { money } = useMoney();
    const navigate = useNavigate();
    const { t } = useTranslation();
    const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);

    const [searchQuery, setSearchQuery] = useState('');
    const [kind, setKind] = useState<KindFilter>('ALL');
    const [month, setMonth] = useState<Date | null>(new Date());

    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [descriptionFilter, setDescriptionFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState<'ALL' | 'COMPLETED' | 'PENDING'>('ALL');
    const [categoryFilter, setCategoryFilter] = useState('');
    const [accountFilter, setAccountFilter] = useState('');
    const [minAmount, setMinAmount] = useState('');
    const [maxAmount, setMaxAmount] = useState('');

    const catName = (id: string) => categories.find(c => c.id === id)?.name || '';
    const accName = (id: string) => accounts.find(a => a.id === id)?.name || '';

    // Chips de filtro ativo: um por filtro do modal, na mesma regra do contador.
    const activeChips = useMemo(() => {
        const chips: { key: string; label: string; clear: () => void }[] = [];
        const fmt = (d: string) => d.split('-').reverse().join('/');
        if (startDate) chips.push({ key: 'start', label: `De ${fmt(startDate)}`, clear: () => setStartDate('') });
        if (endDate) chips.push({ key: 'end', label: `Até ${fmt(endDate)}`, clear: () => setEndDate('') });
        if (descriptionFilter) chips.push({ key: 'desc', label: `Descrição: ${descriptionFilter}`, clear: () => setDescriptionFilter('') });
        if (statusFilter !== 'ALL') chips.push({ key: 'status', label: statusFilter === 'COMPLETED' ? 'Conciliado' : 'Pendente', clear: () => setStatusFilter('ALL') });
        if (categoryFilter) chips.push({ key: 'cat', label: catName(categoryFilter) || 'Categoria', clear: () => setCategoryFilter('') });
        if (accountFilter) chips.push({ key: 'acc', label: accName(accountFilter) || 'Conta', clear: () => setAccountFilter('') });
        if (minAmount) chips.push({ key: 'min', label: `Mín. ${minAmount}`, clear: () => setMinAmount('') });
        if (maxAmount) chips.push({ key: 'max', label: `Máx. ${maxAmount}`, clear: () => setMaxAmount('') });
        return chips;
    }, [startDate, endDate, descriptionFilter, statusFilter, categoryFilter, accountFilter, minAmount, maxAmount, categories, accounts]);
    const activeFiltersCount = activeChips.length;

    const clearFilters = () => {
        setStartDate(''); setEndDate(''); setDescriptionFilter(''); setStatusFilter('ALL');
        setCategoryFilter(''); setAccountFilter(''); setMinAmount(''); setMaxAmount('');
    };

    const monthKey = month ? toLocalISODate(month).slice(0, 7) : '';

    // Base: tudo que passa nos filtros, exceto o seletor Todas/Entradas/Saídas/Pendentes (para os contadores dos chips)
    const baseFiltered = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        return transactions.filter(tx => {
            const day = dayOf(tx.date);
            if (monthKey && !startDate && !endDate && !day.startsWith(monthKey)) return false;
            if (query && !tx.description.toLowerCase().includes(query) && !tx.amount.toString().includes(query)) return false;
            if (descriptionFilter && !tx.description.toLowerCase().includes(descriptionFilter.toLowerCase())) return false;
            if (startDate && day < startDate) return false;
            if (endDate && day > endDate) return false;
            if (statusFilter !== 'ALL' && tx.status !== statusFilter) return false;
            if (categoryFilter && tx.categoryId !== categoryFilter) return false;
            if (accountFilter && tx.accountId !== accountFilter && tx.toAccountId !== accountFilter) return false;
            if (minAmount && tx.amount < parseFloat(minAmount)) return false;
            if (maxAmount && tx.amount > parseFloat(maxAmount)) return false;
            return true;
        });
    }, [transactions, searchQuery, monthKey, startDate, endDate, descriptionFilter, statusFilter, categoryFilter, accountFilter, minAmount, maxAmount]);

    const pendingCount = baseFiltered.filter(tx => tx.status === 'PENDING').length;

    const visible = useMemo(() => baseFiltered.filter(tx => {
        if (kind === 'INCOME') return tx.type === 'INCOME';
        if (kind === 'EXPENSE') return tx.type === 'EXPENSE';
        if (kind === 'PENDING') return tx.status === 'PENDING';
        return true;
    }).sort((a, b) => dayOf(b.date).localeCompare(dayOf(a.date)) || new Date(b.date).getTime() - new Date(a.date).getTime()),
    [baseFiltered, kind]);

    // Totais: só movimentos efetivados; faturas/pagamentos (memo) e transferências ficam fora.
    const counts = (tx: Transaction) => tx.status === 'COMPLETED' && tx.type !== 'TRANSFER' && !isInvoiceSettlement(tx);
    const totals = useMemo(() => {
        let income = 0, expense = 0;
        visible.forEach(tx => { if (counts(tx)) { if (tx.type === 'INCOME') income += tx.amount; else expense += tx.amount; } });
        return { income, expense };
    }, [visible]);

    const groups = useMemo(() => {
        const map = new Map<string, Transaction[]>();
        visible.forEach(tx => {
            const k = dayOf(tx.date);
            map.set(k, [...(map.get(k) || []), tx]);
        });
        return Array.from(map.entries());
    }, [visible]);

    const hasAny = transactions.length > 0;
    const hasRange = !!startDate || !!endDate; // período De/Até substitui o seletor de mês
    const hasRefinement = activeFiltersCount > 0 || searchQuery !== '' || kind !== 'ALL';

    const metaOf = (tx: Transaction): string => {
        if (tx.type === 'TRANSFER') return `${accName(tx.accountId) || 'Conta'} → ${accName(tx.toAccountId || '') || 'Conta'}`;
        const card = tx.creditCardId ? creditCards.find(c => c.id === tx.creditCardId) : undefined;
        const origin = card ? `Cartão ${card.name}` : accName(tx.accountId);
        const cat = isInvoiceBill(tx) ? 'Fatura' : tx.categoryId === 'pay' ? 'Pagamento de fatura' : catName(tx.categoryId);
        return [origin, cat].filter(Boolean).join(' · ');
    };

    return (
        <div className="pb-20 animate-fade-in max-w-3xl mx-auto">
            <div className="flex items-center justify-between mb-3">
                <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">{t('transactions.title')}</h1>
                <button
                    type="button"
                    onClick={() => setIsFilterModalOpen(true)}
                    className={`min-h-11 min-w-11 px-3 rounded-xl flex items-center justify-center gap-2 border text-sm font-semibold ${activeFiltersCount > 0 ? 'bg-primary-100 border-primary-700 text-primary-800 dark:bg-primary-500/15 dark:border-primary-400 dark:text-primary-400' : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'}`}
                    aria-label={activeFiltersCount > 0 ? `Filtrar transações, ${activeFiltersCount} filtros ativos` : 'Filtrar transações'}
                >
                    <Icon name="filter_list" size={20} />
                    {activeFiltersCount > 0 && <span className="text-xs">{activeFiltersCount}</span>}
                </button>
            </div>

            <div className="flex items-center justify-between mb-3 min-h-11">
                {hasRange ? (
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-300">Período personalizado (De/Até)</p>
                ) : month ? (
                    <>
                        <DateNavigator date={month} onChange={setMonth} format="month-year" variant="minimal" />
                        <button type="button" className="min-h-11 px-2 text-sm font-semibold text-primary-700 dark:text-primary-400" onClick={() => setMonth(null)}>Ver tudo</button>
                    </>
                ) : (
                    <>
                        <p className="text-sm font-medium text-slate-700 dark:text-slate-300">Todo o período</p>
                        <button type="button" className="min-h-11 px-2 text-sm font-semibold text-primary-700 dark:text-primary-400" onClick={() => setMonth(new Date())}>Ver por mês</button>
                    </>
                )}
            </div>

            <div className="relative mb-3">
                <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600 dark:text-slate-400 pointer-events-none" size={20} />
                <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar transações"
                    aria-label="Buscar transações"
                    className="w-full min-h-12 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl pl-10 pr-4 text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                />
            </div>

            <div className="flex gap-2 overflow-x-auto no-scrollbar mb-3" role="group" aria-label="Tipo de transação">
                {(Object.keys(KIND_LABEL) as KindFilter[]).map(k => (
                    <button
                        key={k}
                        type="button"
                        aria-pressed={kind === k}
                        onClick={() => setKind(k)}
                        className={`min-h-11 px-4 rounded-full text-sm font-medium whitespace-nowrap border ${kind === k ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100' : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'}`}
                    >
                        {KIND_LABEL[k]}{k === 'PENDING' && pendingCount > 0 ? ` ${pendingCount}` : ''}
                    </button>
                ))}
            </div>

            {activeChips.length > 0 && (
                <div className="mb-3 flex flex-wrap items-center gap-2">
                    {activeChips.map(c => (
                        <button key={c.key} type="button" onClick={c.clear} aria-label={`Remover filtro ${c.label}`}
                            className="min-h-11 inline-flex items-center gap-1 pl-3 pr-2 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
                            {c.label} <Icon name="close" size={14} />
                        </button>
                    ))}
                    <button type="button" onClick={clearFilters} className="min-h-11 px-2 text-xs font-semibold text-danger-700 dark:text-danger-400 underline ml-auto">{t('common.clear')}</button>
                </div>
            )}

            {!isTransactionsLoading && hasAny && (
                <div className="grid grid-cols-2 gap-3 mb-4">
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3">
                        <p className="text-xs text-slate-600 dark:text-slate-400">{hasRange ? 'Entradas no período' : month ? 'Entradas no mês' : 'Entradas'}</p>
                        <p className="text-base font-semibold text-primary-700 dark:text-primary-400 tabular-nums">{money(totals.income)}</p>
                    </div>
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3">
                        <p className="text-xs text-slate-600 dark:text-slate-400">{hasRange ? 'Saídas no período' : month ? 'Saídas no mês' : 'Saídas'}</p>
                        <p className="text-base font-semibold text-slate-900 dark:text-slate-100 tabular-nums">{money(totals.expense)}</p>
                    </div>
                </div>
            )}

            {isTransactionsLoading ? (
                <SkeletonTransactionList count={5} />
            ) : groups.length > 0 ? (
                <div className="space-y-5">
                    {groups.map(([day, txs]) => {
                        const dayNet = txs.filter(counts).reduce((s, tx) => s + (tx.type === 'INCOME' ? tx.amount : -tx.amount), 0);
                        return (
                            <section key={day} aria-label={dayLabel(day)}>
                                <div className="flex items-center justify-between mb-2 px-1">
                                    <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300">{dayLabel(day)}</h2>
                                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300 tabular-nums">{money(dayNet, { signed: true })}</span>
                                </div>
                                <ul className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-card divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden">
                                    {txs.map(tx => {
                                        const isPending = tx.status === 'PENDING';
                                        const isIncome = tx.type === 'INCOME';
                                        const isTransfer = tx.type === 'TRANSFER';
                                        const cat = categories.find(c => c.id === tx.categoryId);
                                        const icon = isTransfer ? 'swap_horiz' : isInvoiceBill(tx) ? 'receipt_long' : tx.categoryId === 'pay' ? 'credit_score' : cat?.icon || 'payments';
                                        return (
                                            <li key={tx.id}>
                                                <button
                                                    type="button"
                                                    onClick={() => navigate(`/edit-transaction/${tx.id}`)}
                                                    className="w-full min-h-16 px-3 py-2 flex items-center gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500"
                                                >
                                                    <span className={`size-10 rounded-xl flex items-center justify-center shrink-0 ${isIncome ? 'bg-primary-100 text-primary-800 dark:bg-primary-500/15 dark:text-primary-400' : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'}`}>
                                                        <Icon name={icon} size={20} />
                                                    </span>
                                                    <span className="flex-1 min-w-0">
                                                        <span className="flex items-center gap-2">
                                                            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">{tx.description}</span>
                                                            {isPending && <Badge variant="warning">Pendente</Badge>}
                                                        </span>
                                                        <span className="block text-xs text-slate-600 dark:text-slate-400 truncate">{metaOf(tx)}</span>
                                                    </span>
                                                    <span className={`text-sm font-semibold tabular-nums shrink-0 ${isIncome ? 'text-primary-700 dark:text-primary-400' : 'text-slate-900 dark:text-slate-100'}`}>
                                                        {isTransfer ? money(tx.amount) : `${isIncome ? '+' : '−'} ${money(tx.amount)}`}
                                                    </span>
                                                </button>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </section>
                        );
                    })}
                </div>
            ) : !hasAny ? (
                <EmptyState
                    icon="receipt_long"
                    title="Nenhuma transação ainda"
                    description="Lance sua primeira receita ou despesa para ver o extrato."
                    action={<Button onClick={() => navigate('/new-transaction')}>Nova transação</Button>}
                />
            ) : (
                <EmptyState
                    icon="search_off"
                    title="Nenhuma transação encontrada"
                    description={searchQuery ? `Nada para "${searchQuery}" com os filtros atuais.` : hasRange ? 'Nada no período De/Até selecionado. Ajuste as datas ou limpe o período.' : month ? 'Nada neste período. Navegue pelos meses ou veja tudo.' : 'Nada com os filtros atuais.'}
                    action={hasRange ? <Button variant="secondary" onClick={() => { setStartDate(''); setEndDate(''); }}>Limpar período</Button> : hasRefinement ? <Button variant="secondary" onClick={() => { clearFilters(); setSearchQuery(''); setKind('ALL'); }}>Limpar filtros</Button> : <Button variant="secondary" onClick={() => setMonth(null)}>Ver tudo</Button>}
                />
            )}

            <Modal isOpen={isFilterModalOpen} onClose={() => setIsFilterModalOpen(false)} title={t('transactions.filters')}>
                <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                        <Input label="De" type="date" fullWidth value={startDate} onChange={e => setStartDate(e.target.value)} />
                        <Input label="Até" type="date" fullWidth value={endDate} onChange={e => setEndDate(e.target.value)} />
                    </div>
                    <Input label={t('transactions.description')} type="text" fullWidth value={descriptionFilter} onChange={e => setDescriptionFilter(e.target.value)} />
                    <div className="grid grid-cols-2 gap-3">
                        <Select label={t('transactions.status')} fullWidth value={statusFilter} onChange={e => setStatusFilter(e.target.value as 'ALL' | 'COMPLETED' | 'PENDING')}
                            options={[{ value: 'ALL', label: 'Todos' }, { value: 'COMPLETED', label: 'Conciliado' }, { value: 'PENDING', label: 'Pendente' }]} />
                        <Select label={t('transactions.category')} fullWidth value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)}
                            options={[{ value: '', label: 'Todas' }, ...categories.map(c => ({ value: c.id, label: c.name }))]} />
                    </div>
                    <Select label={t('transactions.account')} fullWidth value={accountFilter} onChange={e => setAccountFilter(e.target.value)}
                        options={[{ value: '', label: 'Todas as contas' }, ...accounts.map(a => ({ value: a.id, label: a.name }))]} />
                    <div className="grid grid-cols-2 gap-3">
                        <Input label="Valor mínimo" type="number" inputMode="decimal" fullWidth value={minAmount} onChange={e => setMinAmount(e.target.value)} />
                        <Input label="Valor máximo" type="number" inputMode="decimal" fullWidth value={maxAmount} onChange={e => setMaxAmount(e.target.value)} />
                    </div>
                    <div className="pt-2 flex gap-3">
                        <Button variant="ghost" fullWidth onClick={() => { clearFilters(); setIsFilterModalOpen(false); }}>{t('common.clear')}</Button>
                        <Button fullWidth onClick={() => setIsFilterModalOpen(false)}>{t('common.apply')}</Button>
                    </div>
                </div>
            </Modal>
        </div>
    );
};
