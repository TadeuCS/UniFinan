import React from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../../context/AppContext'
import { Icon } from '../ui/Icon'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts'
import { BANK_PROVIDERS } from '../../constants'

export const Dashboard: React.FC = () => {
  const { user, partner, accounts, creditCards, transactions, gamification, categories } = useApp()

  // 1. Calculate Balances
  // "Available" = Checking + Cash (Liquidity for daily transactions)
  // "Invested" = Savings + Investment (Guarded money for goals)
  const availableBalance = accounts
    .filter((a) => a.type === 'CHECKING' || a.type === 'CASH')
    .reduce((acc, curr) => acc + curr.balance, 0)

  const investedBalance = accounts
    .filter((a) => a.type === 'INVESTMENT' || a.type === 'SAVINGS')
    .reduce((acc, curr) => acc + curr.balance, 0)

  // const totalWealth = availableBalance + investedBalance

  // 2. Projected Balance (Current Available + Pending Transactions due this month)
  // Only consider pending transactions that affect Checking/Cash accounts
  const today = new Date()
  const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1)
  const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0)

  const pendingMonthTransactions = transactions.filter((t) => {
    const tDate = new Date(t.date)
    const account = accounts.find((a) => a.id === t.accountId)
    // Only count transactions from liquid accounts
    const isLiquidAccount = account && (account.type === 'CHECKING' || account.type === 'CASH')

    return (
      t.status === 'PENDING' &&
      tDate >= startOfMonth &&
      tDate <= endOfMonth &&
      !t.creditCardId &&
      isLiquidAccount
    )
  })

  const pendingIncome = pendingMonthTransactions
    .filter((t) => t.type === 'INCOME')
    .reduce((acc, t) => acc + t.amount, 0)

  const pendingExpense = pendingMonthTransactions
    .filter((t) => t.type === 'EXPENSE' || t.type === 'TRANSFER')
    .reduce((acc, t) => acc + t.amount, 0)

  const projectedBalance = availableBalance + pendingIncome - pendingExpense

  // Projection Chart Data (Mock + Real)
  const projectionData = [
    { name: 'Atual', saldo: availableBalance },
    { name: 'Fim Mês', saldo: projectedBalance },
    { name: '+1 Mês', saldo: projectedBalance * 1.1 },
    { name: '+2 Mês', saldo: projectedBalance * 1.15 },
    { name: '+3 Mês', saldo: projectedBalance * 1.25 },
  ]

  // Spending by Category (Completed Only)
  const expenseTransactions = transactions.filter(
    (t) => t.type === 'EXPENSE' && t.status === 'COMPLETED'
  )
  const spendingByCategory = expenseTransactions.reduce(
    (acc, curr) => {
      const existing = acc.find((x) => x.catId === curr.categoryId)
      if (existing) {
        existing.value += curr.amount
      } else {
        acc.push({ catId: curr.categoryId, value: curr.amount })
      }
      return acc
    },
    [] as { catId: string; value: number }[]
  )

  const pieData = spendingByCategory.map((item) => {
    const category = categories.find((c) => c.id === item.catId)
    return {
      name: category ? category.name : 'Outros',
      value: item.value,
    }
  })
  const COLORS = ['#10b981', '#f59e0b', '#6366f1', '#ec4899', '#3b82f6']

  // --- BUDGET TRACKING LOGIC ---
  const budgetData = categories
    .filter((c) => c.type === 'EXPENSE' && c.budgetLimit && c.budgetLimit > 0)
    .map((c) => {
      // Filter expenses for this category in the current month
      const spentInMonth = transactions
        .filter((t) => {
          const tDate = new Date(t.date)
          return (
            t.categoryId === c.id &&
            t.type === 'EXPENSE' &&
            tDate.getMonth() === today.getMonth() &&
            tDate.getFullYear() === today.getFullYear()
          )
        })
        .reduce((sum, t) => sum + t.amount, 0)

      return {
        category: c,
        limit: c.budgetLimit || 0,
        spent: spentInMonth,
        percent: Math.min((spentInMonth / (c.budgetLimit || 1)) * 100, 100),
      }
    })
    .sort((a, b) => b.percent - a.percent) // Sort by highest percentage used

  return (
    <div className="space-y-6 pb-20">
      {/* Family Header */}
      <div className="flex items-center justify-between bg-gradient-to-r from-primary-800 to-primary-600 p-6 rounded-3xl text-white shadow-lg shadow-primary-900/20">
        <div className="w-full">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-primary-100 text-xs font-medium mb-1 flex items-center gap-1">
                Saldo Disponível (Dia a dia)
                <span title="Soma de Contas Corrente e Dinheiro">
                  <Icon name="info" size={14} className="opacity-70" />
                </span>
              </p>
              <h2 className="text-3xl font-bold tracking-tight">
                R$ {availableBalance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </h2>
              {investedBalance > 0 && (
                <p className="text-[10px] text-primary-200 mt-1 opacity-80">
                  + R$ {investedBalance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} em
                  Investimentos/Metas
                </p>
              )}
            </div>

            <div className="text-right">
              <p className="text-primary-200 text-xs font-medium mb-1">Previsto (Mês)</p>
              <h2 className="text-xl font-bold text-primary-100">
                R$ {projectedBalance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </h2>
            </div>
          </div>

          <div className="flex justify-between items-end mt-4">
            <div className="flex -space-x-3">
              {user && (
                <img
                  src={user.avatar}
                  alt={user.name}
                  className="w-8 h-8 rounded-full border-2 border-primary-600"
                />
              )}
              {partner && (
                <img
                  src={partner.avatar}
                  alt={partner.name}
                  className="w-8 h-8 rounded-full border-2 border-primary-600"
                />
              )}
            </div>
            <div className="flex items-center gap-1 bg-white/20 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-bold">
              <Icon name="trophy" size={14} className="text-amber-300" filled />
              {gamification.totalPoints} pts
            </div>
          </div>
        </div>
      </div>

      {/* Projection Chart */}
      <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-bold text-slate-700">Proteção de Saldo</h3>
          <Icon name="trending_up" className="text-emerald-500" />
        </div>
        <div className="h-40 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={projectionData}>
              <defs>
                <linearGradient id="colorSaldo" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <Tooltip
                contentStyle={{
                  borderRadius: '12px',
                  border: 'none',
                  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                }}
                itemStyle={{ color: '#065f46', fontWeight: 'bold' }}
                formatter={(value: number) => [`R$ ${value.toFixed(2)}`, 'Saldo Disponível']}
              />
              <Area
                type="monotone"
                dataKey="saldo"
                stroke="#10b981"
                strokeWidth={3}
                fillOpacity={1}
                fill="url(#colorSaldo)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* BUDGET TRACKING */}
      <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-bold text-slate-700">Orçamento Mensal</h3>
          <Link to="/categories" className="text-xs font-bold text-primary-600">
            Gerenciar
          </Link>
        </div>

        {budgetData.length > 0 ? (
          <div className="space-y-4">
            {budgetData.map((item) => (
              <div key={item.category.id} className="space-y-1.5">
                <div className="flex justify-between items-center text-sm">
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center bg-opacity-20 ${item.category.color.replace('text-', 'bg-').split(' ')[0]} ${item.category.color.split(' ')[1]}`}
                    >
                      <Icon name={item.category.icon} size={14} />
                    </div>
                    <span className="font-medium text-slate-700">{item.category.name}</span>
                  </div>
                  <span className="text-xs font-medium text-slate-500">
                    {item.spent.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })} /{' '}
                    {item.limit.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${item.percent > 90 ? 'bg-red-500' : item.percent > 70 ? 'bg-amber-400' : 'bg-primary-500'}`}
                    style={{ width: `${item.percent}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-6 text-slate-400 text-sm">
            Nenhum orçamento definido. <br />
            <Link to="/categories" className="underline text-primary-500">
              Configurar Limites
            </Link>
          </div>
        )}
      </div>

      {/* Credit Cards ScrollView */}
      {creditCards && creditCards.length > 0 && (
        <div>
          <div className="flex justify-between items-end mb-3 px-1">
            <h3 className="font-bold text-slate-700">Meus Cartões</h3>
            <Link
              to="/add-card"
              className="text-primary-600 text-sm font-bold hover:bg-primary-50 px-2 py-1 rounded-lg transition-colors"
            >
              + Novo
            </Link>
          </div>
          <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2 px-1">
            {creditCards.map((card) => {
              const available = card.limit - card.currentInvoice
              const percentage = (card.currentInvoice / card.limit) * 100

              return (
                <Link
                  to={`/edit-card/${card.id}`}
                  key={card.id}
                  className={`min-w-[300px] h-[190px] rounded-3xl bg-gradient-to-br ${card.color} p-5 text-white flex flex-col justify-between shadow-lg shadow-slate-200 relative overflow-hidden transition-all active:scale-95`}
                >
                  {/* Header: Name and Brand */}
                  <div className="flex justify-between items-start relative z-10">
                    <div className="flex items-center gap-2">
                      <Icon name="credit_card" className="opacity-80" size={20} />
                      <p className="font-bold tracking-wide text-sm">{card.name}</p>
                    </div>
                    <Icon name="contactless" className="opacity-60" size={20} />
                  </div>

                  {/* Main: Invoice */}
                  <div className="relative z-10 mt-2">
                    <p className="text-[10px] font-bold uppercase opacity-70 tracking-wider mb-0.5">
                      Fatura Atual
                    </p>
                    <p className="text-3xl font-bold tracking-tight">
                      R$ {card.currentInvoice.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </p>

                    {/* Progress Bar */}
                    <div className="w-full bg-black/20 h-1.5 rounded-full overflow-hidden mt-3 mb-1">
                      <div
                        className={`h-full rounded-full ${percentage > 90 ? 'bg-red-400' : 'bg-white/90'}`}
                        style={{ width: `${Math.min(percentage, 100)}%` }}
                      ></div>
                    </div>
                    <div className="flex justify-between text-[10px] opacity-80 font-medium">
                      <span>{percentage.toFixed(0)}% utilizado</span>
                      <span>Limite: {card.limit.toLocaleString('pt-BR')}</span>
                    </div>
                  </div>

                  {/* Footer: Details Grid */}
                  <div className="relative z-10 grid grid-cols-2 gap-4 mt-auto pt-3 border-t border-white/10">
                    <div>
                      <p className="text-[10px] opacity-70 mb-0.5">Disponível</p>
                      <p className="font-bold text-sm">
                        R$ {available.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] opacity-70 mb-0.5">Fecha dia {card.closingDay}</p>
                      <p className="font-bold text-sm text-amber-300">Vence dia {card.dueDay}</p>
                    </div>
                  </div>

                  {/* Decor */}
                  <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-3xl mix-blend-overlay"></div>
                  <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-t from-black/20 to-transparent pointer-events-none"></div>
                </Link>
              )
            })}
          </div>
        </div>
      )}

      {/* Accounts List */}
      <div>
        <div className="flex justify-between items-end mb-3 px-1">
          <h3 className="font-bold text-slate-700">Minhas Contas</h3>
          <Link
            to="/add-account"
            className="text-primary-600 text-sm font-bold hover:bg-primary-50 px-2 py-1 rounded-lg transition-colors"
          >
            + Nova
          </Link>
        </div>
        <div className="space-y-3">
          {accounts.map((acc) => {
            const bankInfo = BANK_PROVIDERS.find((b) => b.id === acc.bankProvider)
            // Highlight liquid accounts vs investment accounts
            const isLiquid = acc.type === 'CHECKING' || acc.type === 'CASH'

            return (
              <Link
                to={`/edit-account/${acc.id}`}
                key={acc.id}
                className={`p-4 rounded-2xl flex justify-between items-center shadow-sm border transition-all hover:bg-slate-50 active:scale-98 ${isLiquid ? 'bg-white border-slate-50' : 'bg-slate-50 border-slate-200'}`}
              >
                <div className="flex items-center gap-3">
                  {bankInfo ? (
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg shadow-sm ${bankInfo.color} ${!isLiquid && 'opacity-70'}`}
                    >
                      {bankInfo.letter}
                    </div>
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                      <Icon
                        name={
                          acc.type === 'CHECKING'
                            ? 'credit_card'
                            : acc.type === 'INVESTMENT'
                              ? 'savings'
                              : 'wallet'
                        }
                      />
                    </div>
                  )}
                  <div>
                    <p className="font-semibold text-slate-800">{acc.name}</p>
                    <div className="flex items-center gap-1">
                      <p className="text-xs text-slate-500 capitalize">{acc.type.toLowerCase()}</p>
                      {!isLiquid && <Icon name="lock" size={10} className="text-slate-400" />}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`font-bold ${isLiquid ? 'text-slate-700' : 'text-slate-500'}`}>
                    R$ {acc.balance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </span>
                  <Icon name="chevron_right" size={20} className="text-slate-300" />
                </div>
              </Link>
            )
          })}
        </div>
      </div>

      {/* Spending Graph */}
      <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100">
        <h3 className="font-bold text-slate-700 mb-4">Despesas por Categoria</h3>
        {pieData.length > 0 ? (
          <div className="h-48 flex justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-24 flex items-center justify-center text-slate-400 text-sm">
            Sem despesas registradas ainda.
          </div>
        )}
      </div>
    </div>
  )
}
