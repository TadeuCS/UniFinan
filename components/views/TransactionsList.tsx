import React, { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../../context/AppContext'
import { Icon } from '../ui/Icon'
import { Modal } from '../ui/Modal'
import { Button } from '../ui/Button'

export const TransactionsList: React.FC = () => {
  const { transactions, categories, accounts } = useApp()
  const navigate = useNavigate()
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false)

  // Filter States
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [descriptionFilter, setDescriptionFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'COMPLETED' | 'PENDING'>('ALL')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [accountFilter, setAccountFilter] = useState('')
  const [minAmount, setMinAmount] = useState('')
  const [maxAmount, setMaxAmount] = useState('')

  const activeFiltersCount = [
    startDate,
    endDate,
    descriptionFilter,
    statusFilter !== 'ALL',
    categoryFilter,
    accountFilter,
    minAmount,
    maxAmount,
  ].filter(Boolean).length

  const filteredTransactions = useMemo(() => {
    return transactions
      .filter((t) => {
        // 1. Description
        if (
          descriptionFilter &&
          !t.description.toLowerCase().includes(descriptionFilter.toLowerCase())
        )
          return false

        // 2. Date Range
        if (startDate && new Date(t.date) < new Date(startDate)) return false
        if (endDate && new Date(t.date) > new Date(endDate)) return false

        // 3. Status (Conciliado)
        if (statusFilter === 'COMPLETED' && t.status !== 'COMPLETED') return false
        if (statusFilter === 'PENDING' && t.status !== 'PENDING') return false

        // 4. Category
        if (categoryFilter && t.categoryId !== categoryFilter) return false

        // 5. Account
        if (accountFilter && t.accountId !== accountFilter) return false

        // 6. Value Range
        if (minAmount && t.amount < parseFloat(minAmount)) return false
        if (maxAmount && t.amount > parseFloat(maxAmount)) return false

        return true
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  }, [
    transactions,
    startDate,
    endDate,
    descriptionFilter,
    statusFilter,
    categoryFilter,
    accountFilter,
    minAmount,
    maxAmount,
  ])

  const clearFilters = () => {
    setStartDate('')
    setEndDate('')
    setDescriptionFilter('')
    setStatusFilter('ALL')
    setCategoryFilter('')
    setAccountFilter('')
    setMinAmount('')
    setMaxAmount('')
    setIsFilterModalOpen(false)
  }

  return (
    <div className="pb-20 animate-fade-in">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-slate-800">Extrato Completo</h2>
        <button
          onClick={() => setIsFilterModalOpen(true)}
          className={`p-2 rounded-xl transition-all flex items-center gap-2 ${activeFiltersCount > 0 ? 'bg-primary-100 text-primary-700 font-bold' : 'bg-white text-slate-500 border border-slate-200 shadow-sm'}`}
        >
          <Icon name="filter_list" size={20} />
          {activeFiltersCount > 0 && <span className="text-xs">{activeFiltersCount}</span>}
        </button>
      </div>

      {/* Active Filters Summary */}
      {activeFiltersCount > 0 && (
        <div className="mb-4 flex flex-wrap gap-2">
          <span className="text-xs font-bold text-slate-400 uppercase self-center mr-1">
            Filtros:
          </span>
          {startDate && (
            <span className="text-[10px] bg-slate-100 px-2 py-1 rounded text-slate-600 border border-slate-200">
              Após: {new Date(startDate).toLocaleDateString()}
            </span>
          )}
          {statusFilter !== 'ALL' && (
            <span className="text-[10px] bg-slate-100 px-2 py-1 rounded text-slate-600 border border-slate-200">
              {statusFilter === 'COMPLETED' ? 'Conciliados' : 'Pendentes'}
            </span>
          )}
          {/* Add more chips as needed */}
          <button
            onClick={clearFilters}
            className="text-[10px] text-red-500 font-bold underline ml-auto"
          >
            Limpar
          </button>
        </div>
      )}

      <div className="space-y-4">
        {filteredTransactions.length > 0 ? (
          filteredTransactions.map((t) => {
            const isPending = t.status === 'PENDING'
            const isCredit = !!t.creditCardId
            return (
              <div
                key={t.id}
                onClick={() => navigate(`/edit-transaction/${t.id}`)}
                className={`p-4 rounded-2xl flex justify-between items-center border shadow-sm cursor-pointer transition-all active:scale-98 ${
                  isPending ? 'bg-slate-50 border-slate-200 opacity-80' : 'bg-white border-slate-50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-2 h-10 rounded-full ${
                      isPending
                        ? 'bg-slate-300'
                        : t.type === 'INCOME'
                          ? 'bg-emerald-500'
                          : isCredit
                            ? 'bg-indigo-500'
                            : 'bg-red-500'
                    }`}
                  />
                  <div className="flex flex-col">
                    <span
                      className={`font-medium ${isPending ? 'text-slate-600' : 'text-slate-800'}`}
                    >
                      {t.description}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-400">
                        {new Date(t.date).toLocaleDateString()}
                      </span>
                      {isPending && (
                        <span className="text-[10px] font-bold bg-slate-200 text-slate-500 px-1.5 rounded">
                          Pendente
                        </span>
                      )}
                      {isCredit && (
                        <span className="text-[10px] font-bold bg-indigo-100 text-indigo-600 px-1.5 rounded">
                          Crédito
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <span
                  className={`font-bold ${isPending ? 'text-slate-500' : t.type === 'INCOME' ? 'text-emerald-600' : 'text-red-600'}`}
                >
                  {t.type === 'INCOME' ? '+' : '-'} R${' '}
                  {t.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </span>
              </div>
            )
          })
        ) : (
          <div className="text-center py-12 text-slate-400">
            <Icon name="search_off" size={48} className="mx-auto mb-2 opacity-50" />
            <p>Nenhuma transação encontrada com estes filtros.</p>
            <button onClick={clearFilters} className="text-primary-600 font-bold text-sm mt-2">
              Limpar Filtros
            </button>
          </div>
        )}
      </div>

      {/* FILTER MODAL */}
      <Modal
        isOpen={isFilterModalOpen}
        onClose={() => setIsFilterModalOpen(false)}
        title="Filtrar Extrato"
      >
        <div className="space-y-4">
          {/* Periodo */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">De</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Até</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-sm"
              />
            </div>
          </div>

          {/* Descrição */}
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
              Descrição
            </label>
            <input
              type="text"
              value={descriptionFilter}
              onChange={(e) => setDescriptionFilter(e.target.value)}
              placeholder="Buscar por nome..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-sm"
            />
          </div>

          {/* Status & Categoria */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                Status
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-sm"
              >
                <option value="ALL">Todos</option>
                <option value="COMPLETED">Conciliado (Pago)</option>
                <option value="PENDING">Pendente</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                Categoria
              </label>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-sm"
              >
                <option value="">Todas</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Conta */}
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
              Conta Bancária
            </label>
            <select
              value={accountFilter}
              onChange={(e) => setAccountFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-sm"
            >
              <option value="">Todas as Contas</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>

          {/* Valor Range */}
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
              Faixa de Valor
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                placeholder="Mín"
                value={minAmount}
                onChange={(e) => setMinAmount(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-sm"
              />
              <span className="text-slate-400">-</span>
              <input
                type="number"
                placeholder="Máx"
                value={maxAmount}
                onChange={(e) => setMaxAmount(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-sm"
              />
            </div>
          </div>

          <div className="pt-2 flex gap-3">
            <Button variant="ghost" fullWidth onClick={clearFilters}>
              Limpar
            </Button>
            <Button fullWidth onClick={() => setIsFilterModalOpen(false)}>
              Aplicar Filtros
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
