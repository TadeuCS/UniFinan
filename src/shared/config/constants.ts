

import { Account, AppState, Category, CreditCard, DashboardCardType, Goal, Transaction, User } from '../types';

export const MOCK_USER: User = {
  id: 'u1',
  name: 'Arthur (Admin)',
  email: 'Arthur@example.com',
  avatar: 'https://ui-avatars.com/api/?name=Arthur&background=0D8ABC&color=fff',
  points: 0,
  role: 'ADMIN',
  permissions: {
    canManageTransactions: true,
    canViewReports: true
  }
};

export const MOCK_PARTNER: User = {
  id: 'u2',
  name: 'Sam (Membro)',
  email: 'sam@example.com',
  avatar: 'https://ui-avatars.com/api/?name=Sam&background=random&color=fff',
  points: 0,
  role: 'MEMBER',
  permissions: {
    canManageTransactions: true,
    canViewReports: true
  }
};

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'c1', name: 'Alimentação', icon: 'restaurant', type: 'EXPENSE', color: 'bg-orange-100 text-orange-600', budgetLimit: 1500 },
  { id: 'c2', name: 'Moradia', icon: 'home', type: 'EXPENSE', color: 'bg-blue-100 text-blue-600', budgetLimit: 2000 },
  { id: 'c3', name: 'Transporte', icon: 'directions_car', type: 'EXPENSE', color: 'bg-zinc-100 text-zinc-600', budgetLimit: 500 },
  { id: 'c4', name: 'Lazer', icon: 'attractions', type: 'EXPENSE', color: 'bg-purple-100 text-purple-600', budgetLimit: 400 },
  { id: 'c5', name: 'Salário', icon: 'payments', type: 'INCOME', color: 'bg-emerald-100 text-emerald-600' },
  { id: 'c6', name: 'Investimentos', icon: 'trending_up', type: 'EXPENSE', color: 'bg-cyan-100 text-cyan-600', budgetLimit: 1000 },
];

// Removed 'logo' property to force consistent CSS fallback rendering
export const BANK_PROVIDERS = [
  { id: 'nubank', name: 'Nubank', color: 'bg-[#820AD1] text-white', letter: 'N' },
  { id: 'itau', name: 'Itaú', color: 'bg-[#EC7000] text-white', letter: 'I' },
  { id: 'santander', name: 'Santander', color: 'bg-[#EC0000] text-white', letter: 'S' },
  { id: 'caixa', name: 'Caixa', color: 'bg-[#005CA9] text-white', letter: 'C' },
  { id: 'mercadopago', name: 'Mercado Pago', color: 'bg-[#009EE3] text-white', letter: 'M' },
  { id: 'inter', name: 'Inter', color: 'bg-[#FF7A00] text-white', letter: 'I' },
  { id: 'c6', name: 'C6 Bank', color: 'bg-[#262626] text-white', letter: 'C' },
  { id: 'bradesco', name: 'Bradesco', color: 'bg-[#CC092F] text-white', letter: 'B' },
  { id: 'other', name: 'Outro', color: 'bg-slate-600 text-white', letter: '?' },
];

export const MOCK_NOTIFICATIONS = [
  { id: 'n1', title: 'Meta Atingida!', message: 'Parabéns! Você alcançou 50% da meta Viagem.', date: new Date().toISOString(), read: false, type: 'TIPS' },
  { id: 'n2', title: 'Fatura Fechada', message: 'A fatura do Nubank fecha amanhã.', date: new Date(Date.now() - 86400000).toISOString(), read: true, type: 'ALERT' },
  { id: 'n3', title: 'Dica do dia', message: 'Que tal rever os gastos com delivery?', date: new Date(Date.now() - 172800000).toISOString(), read: true, type: 'TIPS' },
];

/** Todos os cards possiveis do Dashboard (para mostrar/ocultar em "Organizar"). */
export const ALL_DASHBOARD_CARDS: DashboardCardType[] = ['BALANCE', 'ACCOUNTS', 'CREDIT_CARDS', 'BUDGETS', 'EXPENSES_CHART', 'GAMIFICATION'];
export const DEFAULT_DASHBOARD_LAYOUT: DashboardCardType[] = [...ALL_DASHBOARD_CARDS];

export const EMPTY_STATE: AppState = {
  user: null, 
  familyMembers: [],
  accounts: [],
  creditCards: [],
  categories: DEFAULT_CATEGORIES,
  goals: [],
  transactions: [],
  notifications: [],
  isLoading: false,
  isTransactionsLoading: false,
  settings: {
    theme: 'light',
    language: 'pt-BR',
    isBalanceHidden: false,
    dashboardLayout: [...DEFAULT_DASHBOARD_LAYOUT],
    openFinance: {
        enabled: false,
        provider: null
    },
    security: {
        biometricsEnabled: false,
        pin: '000000', // Default PIN for demo
        requirePinOnAppOpen: false
    },
    notificationSchedule: {
      dailyReminder: true,
      dailyTime: '20:00',
      weeklyReport: true,
      weeklyDay: 'DOM',
      weeklyTime: '09:00',
      billAlerts: true
    }
  },
  gamification: {
    currentStreak: 0,
    totalPoints: 0,
    level: 1,
    suggestedReward: null,
    achievements: [
      { id: 'ac1', name: 'Primeiro Passo', description: 'Registrou a primeira despesa', icon: 'flag', unlocked: false },
      { id: 'ac2', name: 'Economista Jr', description: 'Economizou 10% da renda', icon: 'savings', unlocked: false },
      { id: 'ac3', name: 'Mestre do Orçamento', description: '30 dias seguindo a meta', icon: 'workspace_premium', unlocked: false },
    ]
  }
};

export const INITIAL_STATE: AppState = {
  ...EMPTY_STATE,
  user: MOCK_USER,
  familyMembers: [MOCK_USER, MOCK_PARTNER],
  notifications: MOCK_NOTIFICATIONS as any,
  accounts: [
      { id: 'a1', name: 'Carteira', type: 'CASH', balance: 0.00, openFinanceStatus: 'INACTIVE' }
  ]
};