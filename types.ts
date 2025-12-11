
export type TransactionType = 'EXPENSE' | 'INCOME' | 'TRANSFER';

export type RecurrenceFrequency = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';

export type TransactionStatus = 'PENDING' | 'COMPLETED';

export interface Category {
  id: string;
  name: string;
  icon: string;
  type: 'EXPENSE' | 'INCOME';
  color: string;
  budgetLimit?: number; // Monthly spending limit
}

export interface Account {
  id: string;
  name: string;
  type: 'CHECKING' | 'SAVINGS' | 'INVESTMENT' | 'CASH';
  balance: number;
  bankProvider?: string; // 'nubank' | 'itau' | 'santander' | 'caixa' | 'mercadopago' | 'other'
}

export interface CreditCard {
  id: string;
  name: string;
  limit: number;
  currentInvoice: number; // Sum of expenses in current cycle
  closingDay: number;
  dueDay: number;
  color: string;
  linkedAccountId: string; // The account used to pay the bill
}

export interface TransactionOptions {
  recurrence?: {
    enabled: boolean;
    type: 'INSTALLMENT' | 'RECURRING';
    frequency: RecurrenceFrequency;
    occurrences?: number;
    isInfinite?: boolean;
    currentInstallment?: number;
  };
  initialStatus?: TransactionStatus;
  goalId?: string; // Link transaction to a specific goal
}

export interface Transaction {
  id: string;
  description: string;
  amount: number;
  date: string; // Due Date or Transaction Date
  type: TransactionType;
  categoryId: string;
  accountId: string; // If credit card, this might be null or the linked account, but better to keep explicit creditCardId
  creditCardId?: string; // If present, it's a credit card transaction
  userId: string;
  
  // Status Control
  status: TransactionStatus;
  paidAt?: string; // Date when it was actually paid/received
  
  // Recurrence/Installments
  isRecurring?: boolean;
  frequency?: RecurrenceFrequency;
  installmentCurrent?: number;
  installmentTotal?: number;
  parentTransactionId?: string;
  
  // Goal Linking
  goalId?: string;
}

export interface Goal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  monthlyContribution: number;
  deadline: string;
  icon: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
  points: number;
}

export interface GamificationState {
  currentStreak: number;
  totalPoints: number;
  level: number;
  achievements: Achievement[];
  suggestedReward: string | null;
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  unlocked: boolean;
}

export interface AppState {
  user: User | null; // Nullable if not logged in
  partner: User | null;
  accounts: Account[];
  creditCards: CreditCard[];
  transactions: Transaction[];
  categories: Category[];
  goals: Goal[];
  gamification: GamificationState;
  isLoading: boolean;
}