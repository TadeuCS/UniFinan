import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { AppState, Transaction, Goal, Account, TransactionType, Category, RecurrenceFrequency, TransactionStatus, TransactionOptions, CreditCard, User } from '../types';
import { EMPTY_STATE, DEFAULT_CATEGORIES, INITIAL_STATE, MOCK_USER } from '../constants';
import { supabase } from '../lib/supabase';
import { databaseService } from '../services/databaseService';
import { notificationService } from '../services/notificationService';

// --- CONFIGURATION FLAG ---
// Set to TRUE to use LocalStorage and Mock Data (No Supabase required)
// Set to FALSE to use Real Backend
const IS_DEMO_MODE = true; 

interface AppContextType extends AppState {
  login: (userData?: User) => Promise<void>;
  logout: () => void;
  isAuthLoading: boolean;
  generateInviteLink: () => string;
  shareApp: () => string;
  addTransaction: (transaction: Omit<Transaction, 'id' | 'userId' | 'status'>, options?: TransactionOptions) => void;
  updateTransaction: (transaction: Transaction) => void;
  addTransfer: (fromAccountId: string, toAccountId: string, amount: number, description: string, date: string, options?: TransactionOptions) => void;
  addGoalContribution: (goalId: string, amount: number, sourceAccountId: string, targetAccountId: string, date: string) => void;
  toggleTransactionStatus: (transactionId: string, date: string) => void;
  addGoal: (goal: Omit<Goal, 'id' | 'currentAmount'>) => void;
  addAccount: (account: Omit<Account, 'id'>) => void;
  addCreditCard: (card: Omit<CreditCard, 'id' | 'currentInvoice'>) => void;
  updateCreditCard: (card: CreditCard) => void;
  payCreditCardInvoice: (cardId: string, accountId: string, amount: number, date: string) => void;
  addCategory: (category: Omit<Category, 'id'>) => void;
  updateCategory: (category: Category) => void;
  updateAccount: (account: Account) => void;
  setSuggestedReward: (reward: string) => void;
  refreshData: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const getNextDate = (dateStr: string, frequency: RecurrenceFrequency, count: number): string => {
  const date = new Date(dateStr);
  if (frequency === 'DAILY') {
    date.setDate(date.getDate() + count);
  } else if (frequency === 'WEEKLY') {
    date.setDate(date.getDate() + (count * 7));
  } else if (frequency === 'MONTHLY') {
    date.setMonth(date.getMonth() + count);
  } else if (frequency === 'YEARLY') {
    date.setFullYear(date.getFullYear() + count);
  }
  return date.toISOString();
};

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(EMPTY_STATE);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  // 1. Initialize Data
  useEffect(() => {
    if (IS_DEMO_MODE) {
      console.log("⚠️ APP RUNNING IN DEMO/PREVIEW MODE");
      const localData = localStorage.getItem('finance_app_state_v2');
      if (localData) {
        setState(JSON.parse(localData));
      } else {
        // Load Mock Data for preview
        setState(INITIAL_STATE);
      }
      setIsAuthLoading(false);
      return;
    }

    // Real Backend Logic
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        initializeUser(session.user);
      } else {
        setIsAuthLoading(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        initializeUser(session.user);
      } else {
        setState(EMPTY_STATE);
        setIsAuthLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // 1.5 Persistence for Demo Mode
  useEffect(() => {
    if (IS_DEMO_MODE) {
      localStorage.setItem('finance_app_state_v2', JSON.stringify(state));
    }
  }, [state]);

  // 2. Initialize Realtime Subscription (Only for Real Backend)
  useEffect(() => {
    if (IS_DEMO_MODE || !state.user) return;

    const unsubscribe = databaseService.subscribeToChanges((payload) => {
        refreshData(); 
    });

    return () => {
        unsubscribe();
    };
  }, [state.user]);


  const initializeUser = async (authUser: any) => {
    setIsAuthLoading(true);
    try {
        const user: User = {
            id: authUser.id,
            name: authUser.user_metadata.full_name || authUser.email?.split('@')[0] || 'Usuário',
            email: authUser.email || '',
            avatar: authUser.user_metadata.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(authUser.email)}&background=random`,
            points: 0
        };

        const data = await databaseService.fetchAllData(user.id);
        await databaseService.updateProfile(user);

        setState({
            ...EMPTY_STATE,
            user,
            accounts: data.accounts.length > 0 ? data.accounts : [],
            transactions: data.transactions.map((t: any) => ({...t, amount: Number(t.amount)})),
            categories: data.categories.length > 0 ? data.categories : DEFAULT_CATEGORIES,
            goals: data.goals,
            creditCards: data.creditCards,
            isLoading: false
        });
    } catch (error) {
        console.error("Failed to load user data", error);
    } finally {
        setIsAuthLoading(false);
    }
  };

  const login = async (userData?: User) => {
     setIsAuthLoading(true);
     
     if (IS_DEMO_MODE) {
       // Simulate Login
       setTimeout(() => {
         const userToLogin = userData || MOCK_USER;
         setState(prev => ({ ...prev, user: userToLogin }));
         setIsAuthLoading(false);
       }, 800);
       return;
     }

     const { error } = await supabase.auth.signInWithOAuth({
         provider: 'google',
         options: { redirectTo: window.location.origin }
     });
     if (error) {
         alert('Erro ao conectar com Google: ' + error.message);
         setIsAuthLoading(false);
     }
  };

  const logout = async () => {
    if (IS_DEMO_MODE) {
       setState(EMPTY_STATE);
       // Optional: localStorage.removeItem('finance_app_state_v2'); 
       return;
    }
    await supabase.auth.signOut();
    setState(EMPTY_STATE);
  };

  const generateInviteLink = () => {
    const expires = Date.now() + 5 * 60 * 1000;
    const code = Math.random().toString(36).substring(7);
    return `${window.location.origin}/#/join?code=${code}&exp=${expires}`;
  };

  const shareApp = () => window.location.origin;

  const refreshData = async () => {
      if (IS_DEMO_MODE || !state.user) return; // No fetching in demo mode
      const data = await databaseService.fetchAllData(state.user.id);
      setState(prev => ({
          ...prev,
          accounts: data.accounts,
          transactions: data.transactions,
          goals: data.goals,
          creditCards: data.creditCards,
          categories: data.categories.length > 0 ? data.categories : prev.categories
      }));
  };

  // --- ACTIONS --- 

  const addTransaction = (txData: Omit<Transaction, 'id' | 'userId' | 'status'>, options?: TransactionOptions) => {
    if (!state.user) return;

    const tempId = crypto.randomUUID();
    const newTx: Transaction = {
        ...txData,
        id: tempId,
        userId: state.user.id,
        status: options?.initialStatus || 'COMPLETED',
        paidAt: options?.initialStatus === 'COMPLETED' ? txData.date : undefined,
        isRecurring: options?.recurrence?.enabled,
        frequency: options?.recurrence?.frequency,
        installmentCurrent: options?.recurrence?.currentInstallment,
        installmentTotal: options?.recurrence?.occurrences,
        goalId: options?.goalId
    };

    setState(prev => {
        let newTransactions = [newTx, ...prev.transactions];
        let newAccounts = [...prev.accounts];
        let newCreditCards = [...prev.creditCards];

        // Logic for Account Balance Update (Optimistic)
        if (newTx.status === 'COMPLETED' && !newTx.creditCardId) {
             newAccounts = newAccounts.map(acc => {
                if (acc.id === newTx.accountId) {
                    const change = newTx.type === 'INCOME' ? newTx.amount : -newTx.amount;
                    return { ...acc, balance: acc.balance + change };
                }
                return acc;
            });
        }

        // Logic for Credit Card Invoice Update
        if (newTx.creditCardId && newTx.type === 'EXPENSE') {
            newCreditCards = newCreditCards.map(cc => {
                if (cc.id === newTx.creditCardId) {
                    return { ...cc, currentInvoice: cc.currentInvoice + newTx.amount };
                }
                return cc;
            });
        }
        
        // Gamification Update
        const newPoints = prev.gamification.totalPoints + 10;
        const newStreak = prev.gamification.currentStreak + (new Date().getDate() !== new Date(prev.transactions[0]?.date || 0).getDate() ? 1 : 0);

        return {
            ...prev,
            transactions: newTransactions,
            accounts: newAccounts,
            creditCards: newCreditCards,
            gamification: { ...prev.gamification, totalPoints: newPoints, currentStreak: newStreak }
        };
    });

    if (!IS_DEMO_MODE) {
      databaseService.createTransaction(newTx).then(() => {
          notificationService.sendToUser('partner_id', 'Nova Transação', `${state.user?.name} gastou R$ ${txData.amount}`);
          refreshData();
      });
    }
  };

  const updateTransaction = (updatedTx: Transaction) => {
    setState(prev => ({
        ...prev,
        transactions: prev.transactions.map(t => t.id === updatedTx.id ? updatedTx : t)
    }));
    
    if (!IS_DEMO_MODE) {
       databaseService.updateTransaction(updatedTx).then(() => refreshData());
    }
  };

  const addAccount = (accountData: Omit<Account, 'id'>) => {
      const newAccount = { ...accountData, id: crypto.randomUUID() };
      setState(prev => ({ ...prev, accounts: [...prev.accounts, newAccount] }));
      
      if (!IS_DEMO_MODE) databaseService.createAccount(newAccount);
  };

  const updateAccount = (account: Account) => {
      setState(prev => ({
          ...prev,
          accounts: prev.accounts.map(a => a.id === account.id ? account : a)
      }));
      if (!IS_DEMO_MODE) databaseService.updateAccount(account);
  }

  const addTransfer = (fromAccountId: string, toAccountId: string, amount: number, description: string, date: string, options?: TransactionOptions) => {
    if (!state.user) return;
    
    // Create Withdraw
    addTransaction({
        description: `Transf. para: ${description}`,
        amount,
        type: 'TRANSFER',
        categoryId: 'transfer_out', 
        accountId: fromAccountId,
        date,
    }, { ...options, initialStatus: 'COMPLETED' });

    // Create Deposit (Linked)
    addTransaction({
        description: `Recebido de: ${description}`,
        amount,
        type: 'INCOME', // Technically transfer, but behaves like income for destination
        categoryId: 'transfer_in',
        accountId: toAccountId,
        date,
    }, { ...options, initialStatus: 'COMPLETED' });
  };

  const addGoalContribution = (goalId: string, amount: number, sourceAccountId: string, targetAccountId: string, date: string) => {
      const goal = state.goals.find(g => g.id === goalId);
      if (!goal) return;

      // 1. Create Transfer Transaction
      addTransfer(sourceAccountId, targetAccountId, amount, `Aporte: ${goal.name}`, date);

      // 2. Update Goal Progress
      const updatedGoal = { ...goal, currentAmount: goal.currentAmount + amount };
      setState(prev => ({
          ...prev,
          goals: prev.goals.map(g => g.id === goalId ? updatedGoal : g)
      }));

      // In a real DB scenario, we would update the Goal table here too
  };

  const toggleTransactionStatus = (transactionId: string, date: string) => {
      // Logic to toggle pending/completed would go here
      // For demo, simpler to just edit the transaction
  };

  const addGoal = (goalData: Omit<Goal, 'id' | 'currentAmount'>) => {
      const newGoal: Goal = { ...goalData, id: crypto.randomUUID(), currentAmount: 0 };
      setState(prev => ({ ...prev, goals: [...prev.goals, newGoal] }));
      // DB call would go here
  };

  const addCreditCard = (cardData: Omit<CreditCard, 'id' | 'currentInvoice'>) => {
      const newCard: CreditCard = { ...cardData, id: crypto.randomUUID(), currentInvoice: 0 };
      setState(prev => ({ ...prev, creditCards: [...prev.creditCards, newCard] }));
      // DB call would go here
  };

  const updateCreditCard = (card: CreditCard) => {
      setState(prev => ({ ...prev, creditCards: prev.creditCards.map(c => c.id === card.id ? card : c) }));
      // DB call
  };

  const payCreditCardInvoice = (cardId: string, accountId: string, amount: number, date: string) => {
      const card = state.creditCards.find(c => c.id === cardId);
      if (!card) return;

      // 1. Create Expense on Account
      addTransaction({
          description: `Pagamento Fatura ${card.name}`,
          amount,
          type: 'EXPENSE',
          categoryId: 'credit_card_payment',
          accountId,
          date,
      }, { initialStatus: 'COMPLETED' });

      // 2. Reduce Invoice Amount
      const updatedCard = { ...card, currentInvoice: Math.max(0, card.currentInvoice - amount) };
      updateCreditCard(updatedCard);
  };

  const addCategory = (categoryData: Omit<Category, 'id'>) => {
      const newCat = { ...categoryData, id: crypto.randomUUID() };
      setState(prev => ({ ...prev, categories: [...prev.categories, newCat] }));
      // DB call
  };

  const updateCategory = (category: Category) => {
      setState(prev => ({ ...prev, categories: prev.categories.map(c => c.id === category.id ? category : c) }));
      // DB call
  };

  const setSuggestedReward = (reward: string) => { 
      setState(p => ({...p, gamification: {...p.gamification, suggestedReward: reward}})) 
  };

  return (
    <AppContext.Provider value={{ ...state, isAuthLoading, login, logout, generateInviteLink, shareApp, addTransaction, updateTransaction, addTransfer, addGoalContribution, toggleTransactionStatus, addGoal, addAccount, addCreditCard, updateCreditCard, payCreditCardInvoice, addCategory, updateCategory, updateAccount, setSuggestedReward, refreshData }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used within AppProvider");
  return context;
};