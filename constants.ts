import { AppState, Category, User } from './types'

export const MOCK_USER: User = {
  id: 'u1',
  name: 'Alex',
  email: 'alex@example.com',
  avatar: 'https://picsum.photos/seed/alex/100/100',
  points: 0,
}

export const MOCK_PARTNER: User = {
  id: 'u2',
  name: 'Sam',
  email: 'sam@example.com',
  avatar: 'https://picsum.photos/seed/sam/101/101',
  points: 0,
}

export const DEFAULT_CATEGORIES: Category[] = [
  {
    id: 'c1',
    name: 'Alimentação',
    icon: 'restaurant',
    type: 'EXPENSE',
    color: 'bg-orange-100 text-orange-600',
    budgetLimit: 1500,
  },
  {
    id: 'c2',
    name: 'Moradia',
    icon: 'home',
    type: 'EXPENSE',
    color: 'bg-blue-100 text-blue-600',
    budgetLimit: 2000,
  },
  {
    id: 'c3',
    name: 'Transporte',
    icon: 'directions_car',
    type: 'EXPENSE',
    color: 'bg-zinc-100 text-zinc-600',
    budgetLimit: 500,
  },
  {
    id: 'c4',
    name: 'Lazer',
    icon: 'attractions',
    type: 'EXPENSE',
    color: 'bg-purple-100 text-purple-600',
    budgetLimit: 400,
  },
  {
    id: 'c5',
    name: 'Salário',
    icon: 'payments',
    type: 'INCOME',
    color: 'bg-emerald-100 text-emerald-600',
  },
  {
    id: 'c6',
    name: 'Investimentos',
    icon: 'trending_up',
    type: 'EXPENSE',
    color: 'bg-cyan-100 text-cyan-600',
    budgetLimit: 1000,
  },
]

export const BANK_PROVIDERS = [
  { id: 'nubank', name: 'Nubank', color: 'bg-[#820AD1] text-white', letter: 'N' },
  { id: 'itau', name: 'Itaú', color: 'bg-[#EC7000] text-white', letter: 'I' },
  { id: 'santander', name: 'Santander', color: 'bg-[#EC0000] text-white', letter: 'S' },
  { id: 'caixa', name: 'Caixa', color: 'bg-[#005CA9] text-white', letter: 'C' },
  { id: 'mercadopago', name: 'Mercado Pago', color: 'bg-[#009EE3] text-white', letter: 'M' },
  { id: 'other', name: 'Outro', color: 'bg-slate-600 text-white', letter: '?' },
]

// Initial state for NEW users (Authenticated but empty)
export const EMPTY_STATE: AppState = {
  user: null, // Will be filled on login
  partner: null,
  accounts: [],
  creditCards: [],
  categories: DEFAULT_CATEGORIES,
  goals: [],
  transactions: [],
  isLoading: false,
  gamification: {
    currentStreak: 0,
    totalPoints: 0,
    level: 1,
    suggestedReward: null,
    achievements: [
      {
        id: 'ac1',
        name: 'Primeiro Passo',
        description: 'Registrou a primeira despesa',
        icon: 'flag',
        unlocked: false,
      },
      {
        id: 'ac2',
        name: 'Economista Jr',
        description: 'Economizou 10% da renda',
        icon: 'savings',
        unlocked: false,
      },
      {
        id: 'ac3',
        name: 'Mestre do Orçamento',
        description: '30 dias seguindo a meta',
        icon: 'workspace_premium',
        unlocked: false,
      },
    ],
  },
}

// Legacy Mock Data (Can be used for demo mode if needed)
export const INITIAL_STATE: AppState = {
  ...EMPTY_STATE,
  user: MOCK_USER,
  accounts: [
    { id: 'a1', name: 'Conta Principal', type: 'CHECKING', balance: 0.0, bankProvider: 'nubank' },
  ],
}
