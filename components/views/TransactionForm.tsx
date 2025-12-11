import React, { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useApp } from '../../context/AppContext'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'
import { Modal } from '../ui/Modal'
import { RecurrenceFrequency, TransactionType, TransactionOptions } from '../../types'

// Predefined assets for new categories
const AVAILABLE_ICONS = [
  'restaurant',
  'home',
  'directions_car',
  'attractions',
  'payments',
  'trending_up',
  'shopping_bag',
  'medical_services',
  'school',
  'pets',
  'fitness_center',
  'work',
  'savings',
  'flight',
  'build',
  'child_care',
  'local_bar',
  'movie',
  'sports_esports',
  'wifi',
  'local_grocery_store',
  'coffee',
]

const AVAILABLE_COLORS = [
  { name: 'Laranja', class: 'bg-orange-100 text-orange-600' },
  { name: 'Azul', class: 'bg-blue-100 text-blue-600' },
  { name: 'Verde', class: 'bg-emerald-100 text-emerald-600' },
  { name: 'Roxo', class: 'bg-purple-100 text-purple-600' },
  { name: 'Rosa', class: 'bg-pink-100 text-pink-600' },
  { name: 'Cinza', class: 'bg-zinc-100 text-zinc-600' },
  { name: 'Ciano', class: 'bg-cyan-100 text-cyan-600' },
  { name: 'Vermelho', class: 'bg-red-100 text-red-600' },
]

export const TransactionForm: React.FC = () => {
  const navigate = useNavigate()
  const { id } = useParams<{ id: string }>() // Get ID for edit mode
  const {
    addTransaction,
    updateTransaction,
    addTransfer,
    addCategory,
    categories,
    accounts,
    creditCards,
    transactions,
  } = useApp()

  const [type, setType] = useState<TransactionType>('EXPENSE')
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [isCompleted, setIsCompleted] = useState(true)

  // Payment Method Selection
  const [paymentMethod, setPaymentMethod] = useState<'ACCOUNT' | 'CREDIT_CARD'>('ACCOUNT')
  const [accountId, setAccountId] = useState(accounts[0]?.id || '')
  const [creditCardId, setCreditCardId] = useState(creditCards?.[0]?.id || '')

  // Transfer destination
  const [toAccountId, setToAccountId] = useState(accounts.length > 1 ? accounts[1].id : '')

  // Recurrence & Installment State
  const [isRecurringMode, setIsRecurringMode] = useState(false)
  const [recurrenceType, setRecurrenceType] = useState<'RECURRING' | 'INSTALLMENT'>('INSTALLMENT')
  const [frequency, setFrequency] = useState<RecurrenceFrequency>('MONTHLY')
  const [isInfinite, setIsInfinite] = useState(true)
  const [occurrences, setOccurrences] = useState(2)
  const [currentInstallment, setCurrentInstallment] = useState(1)

  // Category Creation Modal
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false)
  const [newCatName, setNewCatName] = useState('')
  const [newCatIcon, setNewCatIcon] = useState(AVAILABLE_ICONS[0])
  const [newCatColor, setNewCatColor] = useState(AVAILABLE_COLORS[0].class)
  const [newCatBudget, setNewCatBudget] = useState('')

  // Validation Error State
  const [error, setError] = useState<string | null>(null)

  // Load Transaction Data for Editing
  useEffect(() => {
    if (id) {
      const tx = transactions.find((t) => t.id === id)
      if (tx) {
        setAmount(tx.amount.toString())
        setDescription(tx.description)
        setDate(new Date(tx.date).toISOString().split('T')[0])
        setType(tx.type)
        setCategoryId(tx.categoryId)
        setIsCompleted(tx.status === 'COMPLETED')

        if (tx.creditCardId) {
          setPaymentMethod('CREDIT_CARD')
          setCreditCardId(tx.creditCardId)
          // Assuming Expense for Credit Card
          setType('EXPENSE')
        } else {
          setPaymentMethod('ACCOUNT')
          setAccountId(tx.accountId)

          // Handle Transfer Logic logic restoration
          if (tx.type === 'TRANSFER') {
            // Note: Transfer logic in simplified app might be tricky to reverse perfectly
            // because it creates 2 transactions.
            // For now, editing a Transfer might just edit the source side.
          }
        }

        if (tx.isRecurring) {
          setIsRecurringMode(true)
          setRecurrenceType(tx.installmentTotal ? 'INSTALLMENT' : 'RECURRING')
          if (tx.installmentTotal) {
            setOccurrences(tx.installmentTotal)
            setCurrentInstallment(tx.installmentCurrent || 1)
          }
          if (tx.frequency) setFrequency(tx.frequency)
        }
      } else {
        navigate('/')
      }
    }
  }, [id, transactions, navigate])

  useEffect(() => {
    // Set default destination for transfer if needed
    if (accounts.length > 1 && !toAccountId && id === undefined) {
      setToAccountId(accounts.find((a) => a.id !== accountId)?.id || '')
    }
  }, [accounts, accountId, toAccountId, id])

  // Logic to auto-uncheck "Paid" if date is in future (only for new entries)
  useEffect(() => {
    if (!id) {
      const selectedDate = new Date(date)
      const today = new Date()
      selectedDate.setHours(0, 0, 0, 0)
      today.setHours(0, 0, 0, 0)
      if (selectedDate > today) {
        setIsCompleted(false)
      }
    }
  }, [date, id])

  // Clear error when inputs change
  useEffect(() => {
    setError(null)
  }, [amount, accountId, type, paymentMethod])

  // If Credit Card is selected, type must be Expense
  useEffect(() => {
    if (paymentMethod === 'CREDIT_CARD') {
      setType('EXPENSE')
    }
  }, [paymentMethod])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!amount) return
    if (paymentMethod === 'ACCOUNT' && !accountId) return
    if (paymentMethod === 'CREDIT_CARD' && !creditCardId) return

    // --- BALANCE VALIDATION ---
    // Only validate for new transactions (not edits) to prevent blocking corrections
    // Only validate for Expenses or Transfers using Account balance
    if (
      !id &&
      paymentMethod === 'ACCOUNT' &&
      (type === 'EXPENSE' || type === 'TRANSFER') &&
      isCompleted
    ) {
      const selectedAcc = accounts.find((a) => a.id === accountId)
      const value = parseFloat(amount)

      if (selectedAcc && value > selectedAcc.balance) {
        setError(
          `Saldo insuficiente! Disponível em ${selectedAcc.name}: R$ ${selectedAcc.balance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
        )
        return
      }
    }

    const formattedDate = new Date(date).toISOString()
    const isCredit = paymentMethod === 'CREDIT_CARD'
    const finalAccountId = isCredit
      ? creditCards.find((c) => c.id === creditCardId)?.linkedAccountId || ''
      : accountId

    if (id) {
      // --- UPDATE MODE ---
      const txToUpdate = transactions.find((t) => t.id === id)
      if (!txToUpdate) return

      if (type === 'TRANSFER') {
        // Editing transfers complex in this simplified model, treating as basic update
        alert(
          'Edição completa de transferência não suportada nesta versão. Delete e crie novamente.'
        )
        return
      }

      updateTransaction({
        ...txToUpdate,
        description,
        amount: parseFloat(amount),
        date: formattedDate,
        categoryId,
        accountId: finalAccountId,
        creditCardId: isCredit ? creditCardId : undefined,
        status: isCompleted ? 'COMPLETED' : 'PENDING',
      })
    } else {
      // --- CREATE MODE ---
      const transactionOptions: TransactionOptions = {
        recurrence: isRecurringMode
          ? {
              enabled: true,
              type: recurrenceType,
              frequency,
              occurrences:
                recurrenceType === 'INSTALLMENT'
                  ? occurrences
                  : isInfinite
                    ? undefined
                    : occurrences,
              isInfinite: recurrenceType === 'RECURRING' ? isInfinite : false,
              currentInstallment: recurrenceType === 'INSTALLMENT' ? currentInstallment : undefined,
            }
          : undefined,
        initialStatus: isCompleted ? 'COMPLETED' : 'PENDING',
      }

      if (type === 'TRANSFER') {
        if (!toAccountId || accountId === toAccountId) {
          alert('Selecione uma conta de destino diferente da origem.')
          return
        }
        addTransfer(
          accountId,
          toAccountId,
          parseFloat(amount),
          description,
          formattedDate,
          transactionOptions
        )
      } else {
        if (!categoryId) return
        addTransaction(
          {
            description,
            amount: parseFloat(amount),
            type,
            categoryId,
            accountId: finalAccountId,
            creditCardId: isCredit ? creditCardId : undefined,
            date: formattedDate,
          },
          transactionOptions
        )
      }
    }

    navigate('/')
  }

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newCatName) return

    // Use the current form Type (Expense/Income) for the new category
    addCategory({
      name: newCatName,
      icon: newCatIcon,
      color: newCatColor,
      type: type as 'INCOME' | 'EXPENSE',
      budgetLimit: type === 'EXPENSE' && newCatBudget ? parseFloat(newCatBudget) : undefined,
    })

    // Reset Form
    setNewCatName('')
    setNewCatIcon(AVAILABLE_ICONS[0])
    setNewCatBudget('')
    setIsCategoryModalOpen(false)
  }

  const selectedAccount = accounts.find((a) => a.id === accountId)
  const selectedCard = creditCards.find((c) => c.id === creditCardId)

  return (
    <div className="pb-20 animate-fade-in relative">
      <div className="flex items-center gap-4 mb-6">
        <button
          onClick={() => navigate(-1)}
          className="p-2 rounded-full hover:bg-slate-100 transition-colors"
        >
          <Icon name="arrow_back" className="text-slate-600" />
        </button>
        <h2 className="text-xl font-bold text-slate-800">
          {id ? 'Editar Lançamento' : 'Nova Transação'}
        </h2>
      </div>

      <div className="flex gap-2 mb-6 bg-slate-100 p-1 rounded-2xl">
        {(['EXPENSE', 'INCOME', 'TRANSFER'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setType(t)}
            disabled={Boolean(
              (paymentMethod === 'CREDIT_CARD' && t !== 'EXPENSE') || (id && type !== t)
            )} // Lock type in edit mode or credit card
            className={`flex-1 py-3 text-sm font-bold rounded-xl transition-all ${
              type === t
                ? t === 'EXPENSE'
                  ? 'bg-red-500 text-white shadow-md'
                  : t === 'INCOME'
                    ? 'bg-emerald-500 text-white shadow-md'
                    : 'bg-blue-500 text-white shadow-md'
                : 'text-slate-500 hover:bg-white/50 disabled:opacity-30'
            }`}
          >
            {t === 'EXPENSE' ? 'Despesa' : t === 'INCOME' ? 'Receita' : 'Transf.'}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Value Input */}
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase mb-2 pl-2">
            Valor Total
          </label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">
              R$
            </span>
            <input
              type="number"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-2xl py-4 pl-12 pr-4 text-2xl font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="0,00"
              required
            />
          </div>
        </div>

        {/* Date Input */}
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase mb-2 pl-2">Data</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-2xl py-4 px-4 text-slate-800"
            required
          />
        </div>

        {/* Status Checkbox (Only show for Standard Accounts or Income) */}
        {paymentMethod === 'ACCOUNT' && (
          <div
            onClick={() => setIsCompleted(!isCompleted)}
            className={`p-4 rounded-2xl flex items-center gap-3 transition-all cursor-pointer border ${isCompleted ? 'bg-emerald-50 border-emerald-200' : 'bg-slate-50 border-slate-200'}`}
          >
            <div
              className={`w-6 h-6 rounded-lg flex items-center justify-center transition-colors ${isCompleted ? 'bg-emerald-500 text-white' : 'bg-white border border-slate-300'}`}
            >
              {isCompleted && <Icon name="check" size={16} />}
            </div>
            <div>
              <span
                className={`block font-bold text-sm ${isCompleted ? 'text-emerald-700' : 'text-slate-500'}`}
              >
                {isCompleted
                  ? type === 'INCOME'
                    ? 'Recebido'
                    : 'Pago'
                  : type === 'INCOME'
                    ? 'A Receber'
                    : 'A Pagar'}
              </span>
              <span className="text-xs text-slate-400">
                {isCompleted ? 'O valor será contabilizado no saldo.' : 'O valor ficará pendente.'}
              </span>
            </div>
          </div>
        )}

        {/* Description */}
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase mb-2 pl-2">
            Descrição
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-2xl py-4 px-4 text-slate-800 focus:outline-none focus:ring-2 focus:ring-primary-500"
            placeholder="Ex: Compras"
            required
          />
        </div>

        {/* Recurrence Toggle Section - Locked in Edit Mode for Simplicity */}
        {!id && (
          <div className="bg-slate-50 p-4 rounded-3xl border border-slate-100">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div
                  className={`p-2 rounded-xl ${isRecurringMode ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-200 text-slate-400'}`}
                >
                  <Icon name={isRecurringMode ? 'repeat_on' : 'repeat'} size={20} />
                </div>
                <div>
                  <span className="block font-bold text-slate-700 text-sm">Repetir Transação?</span>
                  <span className="text-[10px] text-slate-400">Parcelamento ou Assinatura</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsRecurringMode(!isRecurringMode)}
                className={`w-12 h-7 rounded-full p-1 transition-colors duration-300 ${isRecurringMode ? 'bg-primary-600' : 'bg-slate-300'}`}
              >
                <div
                  className={`w-5 h-5 bg-white rounded-full shadow-md transform transition-transform duration-300 ${isRecurringMode ? 'translate-x-5' : ''}`}
                />
              </button>
            </div>
            {isRecurringMode && (
              <div className="animate-fade-in space-y-4 pt-2 border-t border-slate-200">
                <div className="flex bg-slate-200 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setRecurrenceType('INSTALLMENT')}
                    className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${recurrenceType === 'INSTALLMENT' ? 'bg-white shadow-sm text-slate-800' : 'text-slate-500'}`}
                  >
                    Parcelado (x Vezes)
                  </button>
                  <button
                    type="button"
                    onClick={() => setRecurrenceType('RECURRING')}
                    className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${recurrenceType === 'RECURRING' ? 'bg-white shadow-sm text-slate-800' : 'text-slate-500'}`}
                  >
                    Fixo (Assinatura)
                  </button>
                </div>
                {recurrenceType === 'INSTALLMENT' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-2">
                      Total Parcelas
                    </label>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setOccurrences(Math.max(2, occurrences - 1))}
                        className="w-8 h-10 rounded-l-xl bg-white border border-slate-200 text-slate-600"
                      >
                        <Icon name="remove" size={16} />
                      </button>
                      <div className="flex-1 bg-white border-y border-slate-200 h-10 flex items-center justify-center font-bold text-slate-800">
                        {occurrences}
                      </div>
                      <button
                        type="button"
                        onClick={() => setOccurrences(Math.min(60, occurrences + 1))}
                        className="w-8 h-10 rounded-r-xl bg-white border border-slate-200 text-slate-600"
                      >
                        <Icon name="add" size={16} />
                      </button>
                    </div>
                  </div>
                )}
                {recurrenceType === 'RECURRING' && (
                  <div className="space-y-3 pt-2 border-t border-slate-200">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-2">
                        Frequência da Recorrência
                      </label>
                      <div className="flex gap-2">
                        {(['WEEKLY', 'MONTHLY', 'YEARLY'] as const).map((freq) => (
                          <button
                            key={freq}
                            type="button"
                            onClick={() => setFrequency(freq)}
                            className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${frequency === freq ? 'bg-primary-600 text-white shadow-md' : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-300'}`}
                          >
                            {freq === 'WEEKLY'
                              ? 'Semanal'
                              : freq === 'MONTHLY'
                                ? 'Mensal'
                                : 'Anual'}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-2">
                        Tipo de Duração
                      </label>
                      <div className="space-y-2">
                        <label className="flex items-center gap-2 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                          <input
                            type="radio"
                            name="duration"
                            checked={isInfinite}
                            onChange={() => setIsInfinite(true)}
                            className="w-4 h-4"
                          />
                          <span className="text-sm font-medium text-slate-700">
                            Indefinitivamente (Nunca para)
                          </span>
                        </label>
                        <label className="flex items-center gap-2 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                          <input
                            type="radio"
                            name="duration"
                            checked={!isInfinite}
                            onChange={() => setIsInfinite(false)}
                            className="w-4 h-4"
                          />
                          <span className="text-sm font-medium text-slate-700">
                            Até uma data específica
                          </span>
                        </label>
                      </div>
                    </div>
                    {!isInfinite && (
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-2">
                          Data de Término
                        </label>
                        <input
                          type="date"
                          value={date}
                          onChange={(e) => setDate(e.target.value)}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-primary-600"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Payment Method Selector */}
        {type !== 'TRANSFER' && creditCards && creditCards.length > 0 && (
          <div className="bg-slate-100 p-1 rounded-2xl flex">
            <button
              type="button"
              onClick={() => setPaymentMethod('ACCOUNT')}
              className={`flex-1 py-3 rounded-xl flex items-center justify-center gap-2 text-sm font-bold transition-all ${paymentMethod === 'ACCOUNT' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'}`}
            >
              <Icon name="account_balance" size={18} />
              Conta/Dinheiro
            </button>
            <button
              type="button"
              onClick={() => setPaymentMethod('CREDIT_CARD')}
              className={`flex-1 py-3 rounded-xl flex items-center justify-center gap-2 text-sm font-bold transition-all ${paymentMethod === 'CREDIT_CARD' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'}`}
            >
              <Icon name="credit_card" size={18} />
              Cartão de Crédito
            </button>
          </div>
        )}

        {/* Source Account / Card */}
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase mb-2 pl-2">
            {type === 'TRANSFER'
              ? 'Conta de Origem'
              : paymentMethod === 'CREDIT_CARD'
                ? 'Selecione o Cartão'
                : 'Debitar da Conta'}
          </label>

          {paymentMethod === 'ACCOUNT' ? (
            <>
              <select
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-2xl py-4 px-4 text-slate-800 focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name}
                  </option>
                ))}
              </select>
              {selectedAccount && (
                <div className="flex justify-between items-center bg-slate-50 border border-slate-100 p-3 rounded-xl mt-2 mx-1">
                  <span className="text-xs font-bold text-slate-400 uppercase">
                    Saldo Disponível
                  </span>
                  <span className="font-mono font-bold text-slate-700">
                    R$ {selectedAccount.balance.toLocaleString('pt-BR')}
                  </span>
                </div>
              )}
            </>
          ) : (
            <>
              <select
                value={creditCardId}
                onChange={(e) => setCreditCardId(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-2xl py-4 px-4 text-slate-800 focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                {creditCards.map((cc) => (
                  <option key={cc.id} value={cc.id}>
                    {cc.name} (Disp: R$ {(cc.limit - cc.currentInvoice).toFixed(2)})
                  </option>
                ))}
              </select>
              {selectedCard && id && (
                <div className="bg-amber-50 border border-amber-100 p-3 rounded-xl mt-2 mx-1 text-xs text-amber-800">
                  <strong>Atenção:</strong> A edição alterará o valor da fatura atual do cartão.
                </div>
              )}
            </>
          )}
        </div>

        {/* Categories (Hide for Transfer) */}
        {type !== 'TRANSFER' && (
          <div className="animate-fade-in">
            <label className="block text-xs font-bold text-slate-500 uppercase mb-2 pl-2">
              Categoria
            </label>
            <div className="grid grid-cols-3 gap-2">
              {categories
                .filter((c) => c.type === type)
                .map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryId(cat.id)}
                    className={`p-3 rounded-2xl flex flex-col items-center gap-2 border transition-all ${categoryId === cat.id ? 'border-primary-500 bg-primary-50 text-primary-700 shadow-sm scale-[1.02]' : 'border-slate-100 bg-white text-slate-500'}`}
                  >
                    <Icon name={cat.icon} size={24} />
                    <span className="text-xs font-medium truncate w-full text-center">
                      {cat.name}
                    </span>
                  </button>
                ))}
              <button
                type="button"
                onClick={() => setIsCategoryModalOpen(true)}
                className="p-3 rounded-2xl flex flex-col items-center justify-center gap-2 border border-dashed border-slate-300 bg-slate-50 text-slate-400"
              >
                <Icon name="add" size={24} />
                <span className="text-xs font-medium">Nova</span>
              </button>
            </div>
          </div>
        )}

        {/* Transfer Destination */}
        {type === 'TRANSFER' && (
          <div className="animate-fade-in">
            <label className="block text-xs font-bold text-slate-500 uppercase mb-2 pl-2">
              Conta de Destino
            </label>
            <select
              value={toAccountId}
              onChange={(e) => setToAccountId(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-2xl py-4 pl-12 pr-4 text-slate-800"
              disabled={!!id}
            >
              {accounts
                .filter((a) => a.id !== accountId)
                .map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name}
                  </option>
                ))}
            </select>
          </div>
        )}

        {/* ERROR MESSAGE DISPLAY */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-start gap-3 animate-fade-in">
            <Icon name="error" className="text-red-500 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-red-700">Não foi possível salvar</p>
              <p className="text-xs text-red-600 mt-1">{error}</p>
            </div>
          </div>
        )}

        <Button
          type="submit"
          fullWidth
          className="mt-8 bg-slate-900 text-white shadow-xl shadow-slate-900/20 active:scale-95 transition-transform"
        >
          {id
            ? 'Salvar Alterações'
            : type === 'TRANSFER'
              ? 'Confirmar Transferência'
              : 'Confirmar Lançamento'}
        </Button>
      </form>

      {/* New Category Modal - UPDATED to match ManagementViews */}
      <Modal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        title="Nova Categoria"
      >
        <form onSubmit={handleCreateCategory} className="space-y-4">
          {/* Auto-detected Type Display */}
          <div className="bg-slate-50 p-3 rounded-xl flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500">Tipo da Categoria</span>
            <span
              className={`text-xs font-bold px-2 py-1 rounded-lg ${type === 'EXPENSE' ? 'bg-red-100 text-red-600' : 'bg-emerald-100 text-emerald-600'}`}
            >
              {type === 'EXPENSE' ? 'Despesa' : 'Receita'}
            </span>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Nome</label>
            <input
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-xl p-3 text-slate-800"
              placeholder="Ex: Mercado"
              autoFocus
              required
            />
          </div>

          {/* Budget Limit - Only for Expenses */}
          {type === 'EXPENSE' && (
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-2">
                Limite Mensal (Orçamento)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">
                  R$
                </span>
                <input
                  type="number"
                  step="0.01"
                  value={newCatBudget}
                  onChange={(e) => setNewCatBudget(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl p-3 pl-10 text-slate-800"
                  placeholder="0,00 (Opcional)"
                />
              </div>
            </div>
          )}

          {/* Icon Picker */}
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Ícone</label>
            <div className="grid grid-cols-6 gap-2 bg-slate-50 p-2 rounded-xl border border-slate-200 h-32 overflow-y-auto">
              {AVAILABLE_ICONS.map((i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setNewCatIcon(i)}
                  className={`aspect-square rounded-lg flex items-center justify-center transition-all ${newCatIcon === i ? 'bg-slate-800 text-white' : 'hover:bg-slate-200 text-slate-500'}`}
                >
                  <Icon name={i} size={20} />
                </button>
              ))}
            </div>
          </div>

          {/* Color Picker */}
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Cor</label>
            <div className="flex flex-wrap gap-2">
              {AVAILABLE_COLORS.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => setNewCatColor(c.class)}
                  className={`w-8 h-8 rounded-full border-2 transition-transform ${newCatColor === c.class ? 'border-slate-800 scale-110' : 'border-transparent hover:scale-105'}`}
                >
                  <div
                    className={`w-full h-full rounded-full ${c.class.replace('text-', 'bg-').split(' ')[0]} ${c.class.split(' ')[1]}`}
                  ></div>
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2">
            <Button type="submit" fullWidth>
              Salvar
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
