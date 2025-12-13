
import React, { createContext, useContext, useState, useEffect, ReactNode, useMemo } from 'react';
import { AppState, Transaction, Goal, Account, TransactionType, Category, TransactionStatus, TransactionOptions, CreditCard, User, AppSettings, Notification, DashboardCardType, NotificationSchedule } from '../types';
import { EMPTY_STATE, DEFAULT_CATEGORIES, INITIAL_STATE, MOCK_USER } from '../constants';
import { supabase } from '../lib/supabase';
import { notificationService } from '../services/notificationService';
import { getCycleDates } from '../utils/dateUtils';

const IS_DEMO_MODE = true; 

interface AppContextType extends AppState {
  login: (userData?: User) => Promise<void>;
  logout: () => void;
  isAuthLoading: boolean;
  generateInviteLink: () => string;
  shareApp: () => string;
  
  // Data Actions
  addTransaction: (transaction: Omit<Transaction, 'id' | 'userId' | 'status'>, options?: TransactionOptions) => void;
  updateTransaction: (transaction: Transaction) => void;
  addTransfer: (fromAccountId: string, toAccountId: string, amount: number, description: string, date: string, options?: TransactionOptions) => void;
  addGoalContribution: (goalId: string, amount: number, sourceAccountId: string, targetAccountId: string, date: string) => void;
  toggleTransactionStatus: (transactionId: string, date: string) => void;
  addGoal: (goal: Omit<Goal, 'id' | 'currentAmount'>) => void;
  addAccount: (account: Omit<Account, 'id'>) => void;
  removeAccount: (accountId: string) => void;
  addCreditCard: (card: Omit<CreditCard, 'id' | 'currentInvoice'>) => void;
  updateCreditCard: (card: CreditCard) => void;
  payCreditCardInvoice: (cardId: string, accountId: string, amount: number, date: string) => void;
  addCategory: (category: Omit<Category, 'id'>) => void;
  updateCategory: (category: Category) => void;
  updateAccount: (account: Account) => void;
  setSuggestedReward: (reward: string) => void;
  refreshData: () => void;
  markNotificationAsRead: (id: string) => void;
  
  // Members Management
  addMember: (member: Omit<User, 'id' | 'points' | 'avatar'>) => void;
  updateMember: (member: User) => void;
  removeMember: (memberId: string) => void;
  refreshMemberInvite: (memberId: string) => void;
  generateMemberAccessCode: (memberId: string) => void;
  activateMember: (memberId: string) => void;

  // Settings Actions
  toggleBalanceVisibility: () => void;
  setTheme: (theme: 'LIGHT' | 'DARK') => void;
  updateDashboardLayout: (layout: DashboardCardType[]) => void;
  connectOpenFinance: (providerId: string, accountId: string) => void;
  toggleBiometrics: () => void;
  unlockApp: (pin: string) => boolean;
  updateNotificationPreferences: (schedule: Partial<NotificationSchedule>) => void;

  // Helpers
  getCardStats: (cardId: string) => { openInvoiceAmount: number, nextClosingDate: Date, nextDueDate: Date };
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(EMPTY_STATE);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  // Initialize
  useEffect(() => {
    if (IS_DEMO_MODE) {
      const localData = localStorage.getItem('finance_app_state_v4');
      if (localData) {
        const parsed = JSON.parse(localData);
        if (!parsed.settings) parsed.settings = EMPTY_STATE.settings;
        if (!parsed.settings.dashboardLayout) parsed.settings.dashboardLayout = EMPTY_STATE.settings.dashboardLayout;
        if (!parsed.settings.security) parsed.settings.security = EMPTY_STATE.settings.security; 
        if (!parsed.settings.notificationSchedule) parsed.settings.notificationSchedule = EMPTY_STATE.settings.notificationSchedule; 
        if (!parsed.notifications) parsed.notifications = [];
        if (!parsed.familyMembers) parsed.familyMembers = [parsed.user].filter(Boolean);
        
        setState(parsed);
      } else {
        setState(INITIAL_STATE);
      }
      setIsAuthLoading(false);
      return;
    }
    setIsAuthLoading(false);
  }, []);

  // Persistence
  useEffect(() => {
    if (IS_DEMO_MODE) {
      localStorage.setItem('finance_app_state_v4', JSON.stringify(state));
    }
  }, [state]);

  // Apply Theme
  useEffect(() => {
    const html = document.documentElement;
    if (state.settings.theme === 'DARK') {
        html.classList.add('dark');
    } else {
        html.classList.remove('dark');
    }
  }, [state.settings.theme]);

  // --- AUTOMATIC INVOICE CLOSING LOGIC ---
  useEffect(() => {
      if (state.creditCards.length === 0) return;

      const today = new Date();
      let newTransactions: Transaction[] = [];
      let cardsUpdated = false;

      state.creditCards.forEach(card => {
          // Get the closing date for the PREVIOUS cycle (the one that should be closed by now)
          // To do this, we treat "today" as the reference.
          // If today is May 15 and Close is 10: Previous Close was May 10.
          // We need to check if a bill exists for the cycle ending May 10.
          
          // Logic: Calculate the most recent past closing date
          const closingDay = card.closingDay;
          const currentYear = today.getFullYear();
          const currentMonth = today.getMonth();
          const currentDay = today.getDate();

          let lastClosedDate = new Date(currentYear, currentMonth, closingDay);
          if (currentDay < closingDay) {
              lastClosedDate = new Date(currentYear, currentMonth - 1, closingDay);
          }
          lastClosedDate.setHours(23, 59, 59, 999);

          // Calculate Due Date for this Closed Invoice
          let dueDate = new Date(lastClosedDate);
          if (card.dueDay > card.closingDay) {
              dueDate.setDate(card.dueDay); // Same month/Next month handled by setDate overflow if needed, but usually simple
              // Re-align month if needed. E.g. Closed Jan 25, Due Feb 5.
              // If lastClosedDate is Jan 25. Due Date logic:
              if (dueDate < lastClosedDate) {
                  dueDate.setMonth(dueDate.getMonth() + 1);
              }
          } else {
              // Due day is smaller than closing (e.g. Close 25, Due 5). It's definitely next month.
              dueDate.setMonth(dueDate.getMonth() + 1);
              dueDate.setDate(card.dueDay);
          }
          const dueDateString = dueDate.toISOString().split('T')[0]; // YYYY-MM-DD

          // Check if a Bill Transaction already exists for this Card and Due Date
          const billExists = state.transactions.some(t => 
              t.description.startsWith(`Fatura ${card.name}`) && 
              t.date.startsWith(dueDateString) &&
              t.type === 'EXPENSE'
          );

          if (!billExists) {
              // CALCULATE BILL AMOUNT
              // Sum all expenses for this card that are BEFORE the lastClosedDate
              // AND are not already part of a previous bill (simplification: we just sum by date range)
              // Period: (Previous Previous Closing) < Date <= (Last Closing)
              
              let prevPrevClosing = new Date(lastClosedDate);
              prevPrevClosing.setMonth(prevPrevClosing.getMonth() - 1);
              
              const invoiceExpenses = state.transactions.filter(t => 
                  t.creditCardId === card.id &&
                  t.type === 'EXPENSE' &&
                  new Date(t.date) > prevPrevClosing &&
                  new Date(t.date) <= lastClosedDate
              ).reduce((acc, t) => acc + t.amount, 0);

              if (invoiceExpenses > 0) {
                  // Create the Bill Transaction
                  const billTransaction: Transaction = {
                      id: crypto.randomUUID(),
                      description: `Fatura ${card.name}`,
                      amount: invoiceExpenses,
                      date: dueDate.toISOString(),
                      type: 'EXPENSE',
                      categoryId: 'bill', // internal category
                      accountId: card.linkedAccountId || state.accounts[0]?.id, // Default to linked account
                      userId: state.user?.id || 'system',
                      status: 'PENDING'
                  };
                  newTransactions.push(billTransaction);
                  cardsUpdated = true;
              }
          }
      });

      if (cardsUpdated) {
          setState(prev => ({
              ...prev,
              transactions: [...newTransactions, ...prev.transactions]
          }));
      }

  }, [state.creditCards, state.transactions.length]); // Run when cards or transaction count changes (low frequency)


  // --- HELPER: GET DYNAMIC CARD STATS ---
  const getCardStats = (cardId: string) => {
      const card = state.creditCards.find(c => c.id === cardId);
      if (!card) return { openInvoiceAmount: 0, nextClosingDate: new Date(), nextDueDate: new Date() };

      const { prevCycleClosingDate, cycleClosingDate, cycleDueDate } = getCycleDates(card.closingDay, card.dueDay);

      // Sum transactions happening AFTER the previous closing date (The "Open" window)
      const openInvoiceAmount = state.transactions
          .filter(t => 
              t.creditCardId === cardId && 
              t.type === 'EXPENSE' &&
              new Date(t.date) > prevCycleClosingDate
          )
          .reduce((acc, t) => acc + t.amount, 0);

      return {
          openInvoiceAmount,
          nextClosingDate: cycleClosingDate,
          nextDueDate: cycleDueDate
      };
  };


  // --- ACTIONS ---

  const login = async (userData?: User) => {
     setIsAuthLoading(true);
     const userToLogin = userData || MOCK_USER;
     setState(prev => {
         const existingMemberIndex = prev.familyMembers.findIndex(m => m.id === userToLogin.id);
         let updatedFamily = [...prev.familyMembers];
         if (existingMemberIndex >= 0) {
             updatedFamily[existingMemberIndex] = userToLogin;
         } else {
             updatedFamily = [...updatedFamily, userToLogin];
         }
         return { ...prev, user: userToLogin, familyMembers: updatedFamily };
     });
     setIsAuthLoading(false);
  };

  const logout = async () => { setState(EMPTY_STATE); };

  const toggleBalanceVisibility = () => {
      setState(prev => ({ ...prev, settings: { ...prev.settings, isBalanceHidden: !prev.settings.isBalanceHidden } }));
  };

  const setTheme = (theme: 'LIGHT' | 'DARK') => {
      setState(prev => ({ ...prev, settings: { ...prev.settings, theme } }));
  };

  const updateDashboardLayout = (layout: DashboardCardType[]) => {
      setState(prev => ({ ...prev, settings: { ...prev.settings, dashboardLayout: layout } }));
  };

  const updateNotificationPreferences = (schedule: Partial<NotificationSchedule>) => {
    setState(prev => ({ ...prev, settings: { ...prev.settings, notificationSchedule: { ...prev.settings.notificationSchedule, ...schedule } } }));
  };

  const connectOpenFinance = (providerId: string, accountId: string) => {
      setState(prev => ({
          ...prev,
          accounts: prev.accounts.map(a => a.id === accountId ? { ...a, openFinanceStatus: 'ACTIVE' } : a),
          creditCards: prev.creditCards.map(c => c.id === accountId ? { ...c, openFinanceStatus: 'ACTIVE' } : c),
          settings: { ...prev.settings, openFinance: { enabled: true, provider: 'BELVO' } }
      }));
  };

  const toggleBiometrics = () => {
      setState(prev => ({ ...prev, settings: { ...prev.settings, security: { ...prev.settings.security, biometricsEnabled: !prev.settings.security.biometricsEnabled } } }));
  };

  const unlockApp = (pin: string): boolean => { return pin === state.settings.security.pin; };

  const markNotificationAsRead = (id: string) => {
      setState(prev => ({ ...prev, notifications: prev.notifications.map(n => n.id === id ? { ...n, read: true } : n) }));
  };

  // --- MEMBER MANAGEMENT ---
  const addMember = (memberData: Omit<User, 'id' | 'points' | 'avatar'>) => {
      const inviteToken = crypto.randomUUID().split('-')[0]; 
      const inviteExpiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString(); 
      const newMember: User = { ...memberData, id: crypto.randomUUID(), points: 0, avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(memberData.name)}&background=random&color=fff`, status: 'PENDING', inviteToken, inviteExpiresAt };
      setState(prev => ({ ...prev, familyMembers: [...prev.familyMembers, newMember] }));
  };

  const refreshMemberInvite = (memberId: string) => {
      const inviteToken = crypto.randomUUID().split('-')[0];
      const inviteExpiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
      setState(prev => ({ ...prev, familyMembers: prev.familyMembers.map(m => m.id === memberId ? { ...m, inviteToken, inviteExpiresAt, accessCode: undefined } : m) }));
  };

  const generateMemberAccessCode = (memberId: string) => {
      const accessCode = Math.floor(100000 + Math.random() * 900000).toString();
      setState(prev => ({ ...prev, familyMembers: prev.familyMembers.map(m => m.id === memberId ? { ...m, accessCode } : m) }));
  };

  const activateMember = (memberId: string) => {
      setState(prev => ({
          ...prev,
          familyMembers: prev.familyMembers.map(m => m.id === memberId ? { ...m, status: 'ACTIVE', inviteToken: undefined, inviteExpiresAt: undefined, accessCode: undefined } : m),
          user: prev.user?.id === memberId ? { ...prev.user, status: 'ACTIVE', inviteToken: undefined, inviteExpiresAt: undefined, accessCode: undefined } : prev.user
      }));
  }

  const updateMember = (updatedMember: User) => {
      setState(prev => ({ ...prev, user: prev.user?.id === updatedMember.id ? updatedMember : prev.user, familyMembers: prev.familyMembers.map(m => m.id === updatedMember.id ? updatedMember : m) }));
  };

  const removeMember = (memberId: string) => {
      setState(prev => ({ ...prev, familyMembers: prev.familyMembers.filter(m => m.id !== memberId) }));
  };

  // --- CRUD ---
  const addTransaction = (txData: any, options: any) => {
      const newTx = { ...txData, id: crypto.randomUUID(), userId: state.user?.id || 'u1', status: options?.initialStatus || 'COMPLETED' };
      setState(prev => {
          let accs = [...prev.accounts];
          
          // Only update bank balance if it's NOT a credit card purchase. 
          // Credit card purchases don't affect bank balance immediately.
          if (newTx.status === 'COMPLETED' && !newTx.creditCardId) {
             accs = accs.map(a => a.id === newTx.accountId ? { ...a, balance: a.balance + (newTx.type === 'INCOME' ? newTx.amount : -newTx.amount) } : a);
          }
          
          return {
              ...prev,
              transactions: [newTx, ...prev.transactions],
              accounts: accs,
              gamification: { ...prev.gamification, totalPoints: prev.gamification.totalPoints + 10 }
          };
      });
  };

  const updateTransaction = (tx: Transaction) => setState(p => ({...p, transactions: p.transactions.map(t => t.id === tx.id ? tx : t)}));
  const addTransfer = (from: string, to: string, amount: number, desc: string, date: string) => addTransaction({description: desc, amount, type: 'TRANSFER', accountId: from, categoryId: 't', date}, {initialStatus: 'COMPLETED'});
  const addGoal = (g: any) => setState(p => ({...p, goals: [...p.goals, {...g, id: crypto.randomUUID(), currentAmount: 0}]}));
  const addAccount = (a: any) => setState(p => ({...p, accounts: [...p.accounts, {...a, id: crypto.randomUUID()}]}));
  
  const removeAccount = (accountId: string) => {
      setState(prev => ({
          ...prev,
          accounts: prev.accounts.filter(a => a.id !== accountId),
          transactions: prev.transactions.filter(t => t.accountId !== accountId)
      }));
  };

  const addCreditCard = (c: any) => setState(p => ({...p, creditCards: [...p.creditCards, {...c, id: crypto.randomUUID(), currentInvoice: 0}]}));
  const updateAccount = (a: any) => setState(p => ({...p, accounts: p.accounts.map(acc => acc.id === a.id ? a : acc)}));
  const updateCreditCard = (c: any) => setState(p => ({...p, creditCards: p.creditCards.map(cd => cd.id === c.id ? c : cd)}));
  const updateCategory = (c: any) => setState(p => ({...p, categories: p.categories.map(cat => cat.id === c.id ? c : cat)}));
  const addCategory = (c: any) => setState(p => ({...p, categories: [...p.categories, {...c, id: crypto.randomUUID()}]}));
  const generateInviteLink = () => "https://unifinan.app/invite";
  const shareApp = () => "https://unifinan.app";
  const refreshData = () => {};
  const addGoalContribution = () => {}; 
  const toggleTransactionStatus = () => {};
  
  // Pay Invoice now just marks the "Bill" transaction as completed (or creates a manual payment if needed)
  const payCreditCardInvoice = (cid: string, aid: string, amount: number, date: string) => {
       // Check if there is a PENDING Bill for this card close to this date
       // Ideally we find the specific transaction. For now, create a PAYMENT record.
       // NOTE: A payment is a Transfer from Bank -> Credit Card "Entity" (Conceptually). 
       // In our simplified model, it's an EXPENSE on the Bank Account.
       addTransaction({
           description: `Pagamento Fatura`,
           amount, 
           type: 'EXPENSE', 
           accountId: aid, 
           categoryId: 'pay', 
           date
       }, {initialStatus: 'COMPLETED'});
       
       // Also, find the pending BILL transaction and mark it COMPLETED to remove it from "Pending Bills" list
       setState(prev => ({
           ...prev,
           transactions: prev.transactions.map(t => {
               if (t.description.includes('Fatura') && t.status === 'PENDING' && t.amount === amount) {
                   return { ...t, status: 'COMPLETED' };
               }
               return t;
           })
       }));
  };
  const setSuggestedReward = (r: string) => setState(p => ({...p, gamification: {...p.gamification, suggestedReward: r}}));


  return (
    <AppContext.Provider value={{ 
        ...state, isAuthLoading, login, logout, generateInviteLink, shareApp, 
        addTransaction, updateTransaction, addTransfer, addGoalContribution, toggleTransactionStatus, 
        addGoal, addAccount, removeAccount, addCreditCard, updateCreditCard, payCreditCardInvoice, 
        addCategory, updateCategory, updateAccount, setSuggestedReward, refreshData,
        toggleBalanceVisibility, setTheme, updateDashboardLayout, connectOpenFinance, markNotificationAsRead,
        addMember, updateMember, removeMember, refreshMemberInvite, generateMemberAccessCode, activateMember,
        toggleBiometrics, unlockApp, updateNotificationPreferences,
        getCardStats // Export Helper
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used within AppProvider");
  return context;
};
