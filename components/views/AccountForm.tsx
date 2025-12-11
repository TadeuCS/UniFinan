import React, { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useApp } from '../../context/AppContext'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'
import { Account } from '../../types'
import { BANK_PROVIDERS } from '../../constants'

export const AccountForm: React.FC = () => {
  const navigate = useNavigate()
  const { id } = useParams<{ id: string }>()
  const { addAccount, updateAccount, accounts, transactions } = useApp()

  const [name, setName] = useState('')
  const [balance, setBalance] = useState('')
  const [type, setType] = useState<Account['type']>('CHECKING')
  const [bankProvider, setBankProvider] = useState<string | undefined>(undefined)

  // Load existing data if editing
  useEffect(() => {
    if (id) {
      const existingAccount = accounts.find((acc) => acc.id === id)
      if (existingAccount) {
        setName(existingAccount.name)
        setBalance(existingAccount.balance.toString())
        setType(existingAccount.type)
        setBankProvider(existingAccount.bankProvider)
      } else {
        // ID not found, redirect to home
        navigate('/')
      }
    }
  }, [id, accounts, navigate])

  // Clear bank provider if switching to CASH
  useEffect(() => {
    if (type === 'CASH') {
      setBankProvider(undefined)
    }
  }, [type])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name || !balance) return

    if (id) {
      updateAccount({
        id,
        name,
        balance: parseFloat(balance),
        type,
        bankProvider,
      })
    } else {
      addAccount({
        name,
        balance: parseFloat(balance),
        type,
        bankProvider,
      })
    }

    navigate('/')
  }

  const handleBankSelect = (bankId: string, bankName: string) => {
    setBankProvider(bankId)
    // Auto-fill name if empty or if it matches another bank name
    const isGenericOrEmpty = !name || BANK_PROVIDERS.some((b) => b.name === name)
    // Only auto-fill name in create mode to avoid overwriting custom names in edit mode
    if (!id && isGenericOrEmpty) {
      setName(bankName)
    }
  }

  const accountTypes: {
    value: Account['type']
    label: string
    icon: string
    description: string
  }[] = [
    { value: 'CHECKING', label: 'Conta Corrente', icon: 'credit_card', description: 'Dia a dia' },
    { value: 'SAVINGS', label: 'Poupança', icon: 'savings', description: 'Reservas' },
    {
      value: 'INVESTMENT',
      label: 'Investimentos',
      icon: 'trending_up',
      description: 'Longo prazo',
    },
    { value: 'CASH', label: 'Dinheiro', icon: 'wallet', description: 'Carteira' },
  ]

  // Filter and Sort Transactions for this account
  const accountHistory = id
    ? transactions
        .filter((t) => t.accountId === id)
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    : []

  return (
    <div className="pb-20 animate-fade-in">
      <div className="flex items-center gap-4 mb-6">
        <button
          onClick={() => navigate(-1)}
          className="p-2 rounded-full hover:bg-slate-100 transition-colors"
        >
          <Icon name="arrow_back" className="text-slate-600" />
        </button>
        <h2 className="text-xl font-bold text-slate-800">
          {id ? 'Detalhes da Conta' : 'Nova Conta'}
        </h2>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-6 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm mb-8"
      >
        {/* Type Selection */}
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase mb-3 pl-2">
            Tipo de Conta
          </label>
          <div className="grid grid-cols-2 gap-3">
            {accountTypes.map((accType) => (
              <button
                key={accType.value}
                type="button"
                onClick={() => setType(accType.value)}
                className={`relative p-4 rounded-2xl flex flex-col items-center justify-center gap-2 border-2 transition-all duration-200 ${
                  type === accType.value
                    ? 'border-primary-500 bg-primary-50 text-primary-700 shadow-lg shadow-primary-500/10 scale-[1.02]'
                    : 'border-slate-100 bg-white text-slate-400 hover:border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div
                  className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors mb-1 ${
                    type === accType.value
                      ? 'bg-primary-100 text-primary-600'
                      : 'bg-slate-50 text-slate-300'
                  }`}
                >
                  <Icon name={accType.icon} size={28} filled={type === accType.value} />
                </div>
                <div className="text-center">
                  <span
                    className={`block text-sm font-bold ${type === accType.value ? 'text-primary-900' : 'text-slate-600'}`}
                  >
                    {accType.label}
                  </span>
                  <span className="text-[10px] opacity-70 font-medium">{accType.description}</span>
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

        {/* Bank Selection (Only if not Cash) */}
        {type !== 'CASH' && (
          <div className="animate-fade-in">
            <label className="block text-xs font-bold text-slate-500 uppercase mb-3 pl-2">
              Selecione o Banco
            </label>
            <div className="grid grid-cols-3 gap-3">
              {BANK_PROVIDERS.map((bank) => (
                <button
                  key={bank.id}
                  type="button"
                  onClick={() => handleBankSelect(bank.id, bank.name)}
                  className={`flex flex-col items-center gap-2 p-3 rounded-2xl border-2 transition-all ${
                    bankProvider === bank.id
                      ? 'border-slate-800 bg-slate-50 opacity-100 shadow-sm'
                      : 'border-transparent hover:bg-slate-50 opacity-60 hover:opacity-100'
                  }`}
                >
                  <div
                    className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-xl shadow-sm ${bank.color} ${bankProvider === bank.id ? 'ring-2 ring-offset-2 ring-slate-800' : ''}`}
                  >
                    {bank.letter}
                  </div>
                  <span
                    className={`text-xs font-bold text-center leading-tight ${bankProvider === bank.id ? 'text-slate-800' : 'text-slate-500'}`}
                  >
                    {bank.name}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Name Input */}
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase mb-2 pl-2">
            Nome Personalizado
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 px-4 text-slate-800 focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all placeholder:text-slate-300"
            placeholder="Ex: Nubank Salário, Itaú Poupança..."
            required
          />
        </div>

        {/* Balance Input */}
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase mb-2 pl-2">
            Saldo Atual
          </label>
          <div className="relative group">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold group-focus-within:text-primary-500 transition-colors">
              R$
            </span>
            <input
              type="number"
              step="0.01"
              value={balance}
              onChange={(e) => setBalance(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 pl-12 pr-4 text-xl font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all placeholder:text-slate-300"
              placeholder="0,00"
              required
            />
          </div>
        </div>

        <Button
          type="submit"
          fullWidth
          className="mt-8 bg-slate-900 text-white shadow-xl shadow-slate-900/20 active:scale-95 transition-transform"
        >
          {id ? 'Salvar Alterações' : 'Cadastrar Conta'}
        </Button>
      </form>

      {/* Transaction History Section (Only in Edit Mode) */}
      {id && (
        <div className="animate-fade-in">
          <h3 className="text-lg font-bold text-slate-800 mb-4 px-2 flex items-center gap-2">
            <Icon name="history" className="text-slate-400" />
            Histórico da Conta
          </h3>

          {accountHistory.length > 0 ? (
            <div className="space-y-3">
              {accountHistory.map((t) => (
                <div
                  key={t.id}
                  className="bg-white p-4 rounded-2xl flex justify-between items-center border border-slate-50 shadow-sm"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center ${
                        t.type === 'INCOME'
                          ? 'bg-emerald-100 text-emerald-600'
                          : t.type === 'EXPENSE'
                            ? 'bg-red-100 text-red-600'
                            : 'bg-blue-100 text-blue-600'
                      }`}
                    >
                      <Icon
                        name={
                          t.type === 'INCOME'
                            ? 'arrow_downward'
                            : t.type === 'EXPENSE'
                              ? 'arrow_upward'
                              : 'sync_alt'
                        }
                        size={20}
                      />
                    </div>
                    <div className="flex flex-col">
                      <span className="font-bold text-slate-800 text-sm">{t.description}</span>
                      <span className="text-xs text-slate-400">
                        {new Date(t.date).toLocaleDateString()} &bull;{' '}
                        {new Date(t.date).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`font-bold ${
                      t.type === 'INCOME'
                        ? 'text-emerald-600'
                        : t.type === 'EXPENSE'
                          ? 'text-red-600'
                          : 'text-blue-600'
                    }`}
                  >
                    {t.type === 'INCOME' ? '+' : '-'} R${' '}
                    {t.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 bg-white rounded-3xl border border-slate-100 border-dashed">
              <Icon name="receipt_long" className="text-slate-300 mx-auto mb-2" size={40} />
              <p className="text-slate-500 font-medium">Nenhuma movimentação nesta conta.</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
