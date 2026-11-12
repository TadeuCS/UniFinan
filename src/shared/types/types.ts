

export type TransactionType = 'EXPENSE' | 'INCOME' | 'TRANSFER';

export type RecurrenceFrequency = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';

export type TransactionStatus = 'PENDING' | 'COMPLETED';

export type DashboardCardType = 'BALANCE' | 'ACCOUNTS' | 'CREDIT_CARDS' | 'BUDGETS' | 'EXPENSES_CHART' | 'GAMIFICATION';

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
  bankProvider?: string;
  openFinanceStatus?: 'ACTIVE' | 'INACTIVE' | 'SYNCING';
  lastSyncAt?: string;
}

export interface CreditCard {
  id: string;
  name: string;
  limit: number;
  currentInvoice: number; 
  closingDay: number;
  dueDay: number;
  color: string;
  linkedAccountId: string;
  openFinanceStatus?: 'ACTIVE' | 'INACTIVE';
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
  goalId?: string;
}

export interface Transaction {
  id: string;
  description: string;
  amount: number;
  date: string;
  type: TransactionType;
  categoryId: string;
  accountId: string;
  creditCardId?: string;
  userId: string;
  status: TransactionStatus;
  paidAt?: string;
  isRecurring?: boolean;
  frequency?: RecurrenceFrequency;
  installmentCurrent?: number;
  installmentTotal?: number;
  parentTransactionId?: string; // id da 1a ocorrencia de uma serie (parcelas/recorrencia)
  toAccountId?: string; // destino de uma TRANSFER (creditado ao efetivar)
  settledBills?: Array<{ id: string; paid: number; partial: boolean; prevStatus: TransactionStatus; prevAmount?: number }>; // faturas baixadas por este pagamento (para reabrir)
  invoiceCardId?: string; // cartao a que uma fatura (categoryId 'bill') ou pagamento ('pay') pertence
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

export type UserRole = 'ADMIN' | 'MEMBER';

export interface UserPermissions {
  canManageTransactions: boolean; // Create, Edit, Delete Transactions
  canViewReports: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
  points: number;
  role: UserRole;
  permissions: UserPermissions;
  // Invite & Auth Fields
  status?: 'ACTIVE' | 'PENDING';
  inviteToken?: string;
  inviteExpiresAt?: string; // ISO String
  accessCode?: string; // 6 digit fallback code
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

export interface Notification {
  id: string;
  title: string;
  message: string;
  date: string;
  read: boolean;
  type: 'SYSTEM' | 'ALERT' | 'TIPS';
}

export interface NotificationSchedule {
  dailyReminder: boolean;
  dailyTime: string; // HH:mm format
  weeklyReport: boolean;
  weeklyDay: 'DOM' | 'SEG' | 'TER' | 'QUA' | 'QUI' | 'SEX' | 'SAB';
  weeklyTime: string; // HH:mm format
  billAlerts: boolean; // Automatic alerts for due dates
}

export type AppLanguage = 'pt-BR' | 'en-US' | 'es-ES';

export type ThemeSetting = 'light' | 'dark' | 'system';

export interface AppSettings {
  theme: ThemeSetting;
  language: AppLanguage;
  isBalanceHidden: boolean;
  dashboardLayout: DashboardCardType[];
  openFinance: {
    enabled: boolean;
    provider: 'BELVO' | null;
  };
  security: {
    biometricsEnabled: boolean;
    pin: string | null; // For simplified local auth
    requirePinOnAppOpen: boolean;
  };
  notificationSchedule: NotificationSchedule;
}

export interface AppState {
  user: User | null;
  familyMembers: User[]; // List of all members in the family account
  accounts: Account[];
  creditCards: CreditCard[];
  transactions: Transaction[];
  categories: Category[];
  goals: Goal[];
  gamification: GamificationState;
  notifications: Notification[];
  settings: AppSettings;
  isLoading: boolean;
  isTransactionsLoading: boolean;
}
