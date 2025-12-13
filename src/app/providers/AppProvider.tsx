
import React, { createContext, useContext, useState, useEffect, ReactNode, useMemo } from 'react';
import { AppState, Transaction, Goal, Account, TransactionType, Category, TransactionStatus, TransactionOptions, CreditCard, User, AppSettings, Notification, DashboardCardType, NotificationSchedule, AppLanguage } from '@shared/types';
import { EMPTY_STATE, DEFAULT_CATEGORIES, INITIAL_STATE, MOCK_USER } from '@shared/config/constants';
import { supabase } from '@shared/lib/supabase';
import { databaseService } from '@shared/api/databaseService';
import { notificationService } from '@shared/api/notificationService';
import { getCycleDates } from '@shared/utils/dateUtils';
import { useTranslation } from 'react-i18next';

// ALTERE AQUI: false = Modo Real (Supabase), true = Modo Demonstração (LocalStorage)
const IS_DEMO_MODE = import.meta.env.VITE_IS_DEMO_MODE === 'true';
const SKIP_LOGIN = import.meta.env.VITE_SKIP_LOGIN === 'true';

// Helper para acesso seguro ao storage
const safeStorage = {
  getItem: (key: string) => {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      console.warn('LocalStorage unavailable:', e);
      return null;
    }
  },
  setItem: (key: string, value: string) => {
    try {
      localStorage.setItem(key, value);
    } catch (e) {
      console.warn('LocalStorage unavailable:', e);
    }
  }
};

interface AppContextType extends AppState {
  isDemoMode: boolean;
  login: (type: 'DEMO' | 'GOOGLE' | 'EMAIL', data?: any) => Promise<void>;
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
  setLanguage: (lang: AppLanguage) => void;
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
  const [state, setState] = useState<AppState>({
      ...EMPTY_STATE,
      settings: { ...EMPTY_STATE.settings, language: 'pt-BR' }
  });
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const { i18n } = useTranslation();

  // --- INITIALIZATION & AUTH LISTENER ---
  useEffect(() => {
    const initialize = async () => {
        setIsAuthLoading(true);
        
        // Sync i18n with localStorage if exists, or use default
        const storedLang = localStorage.getItem('i18nextLng') as AppLanguage;
        if (storedLang) {
             setState(prev => ({ ...prev, settings: { ...prev.settings, language: storedLang } }));
        }

        if (IS_DEMO_MODE) {
            // MODO DEMO: Carregar do LocalStorage
            const localData = safeStorage.getItem('finance_app_state_v4');
            if (localData) {
                try {
                    const parsed = JSON.parse(localData);
                    // Mantém o tema salvo pelo usuário, ou usa LIGHT como padrão se não existir
                    const mergedSettings = { 
                        ...INITIAL_STATE.settings, 
                        ...parsed.settings, 
                        language: storedLang || 'pt-BR',
                        theme: parsed.settings?.theme || 'LIGHT' // Garante LIGHT se theme não existir
                    };
                    setState(prev => ({ ...INITIAL_STATE, ...parsed, isLoading: false, settings: mergedSettings }));
                } catch (e) {
                    setState(prev => ({ ...INITIAL_STATE, isLoading: false }));
                }
            } else {
                setState(prev => ({ ...INITIAL_STATE, isLoading: false }));
            }
            
            // Auto-login se SKIP_LOGIN estiver ativado
            if (SKIP_LOGIN) {
                setState(prev => ({ 
                    ...prev, 
                    user: MOCK_USER,
                    familyMembers: [MOCK_USER]
                }));
            }
            
            setIsAuthLoading(false);
        } else {
            // MODO REAL: Verificar Sessão Supabase
            const { data: { session } } = await supabase.auth.getSession();
            
            if (session?.user) {
                console.log("Sessão encontrada, carregando dados...");
                await loadRealData(session.user);
            } else {
                console.log("Nenhuma sessão ativa.");
                setState(prev => ({...EMPTY_STATE, settings: { ...EMPTY_STATE.settings, language: storedLang || 'pt-BR' }}));
                setIsAuthLoading(false);
            }

            // Ouvir mudanças na autenticação (Login, Logout, Token Refresh)
            const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
                console.log("Auth Change:", event);
                if (event === 'SIGNED_IN' && session?.user) {
                    await loadRealData(session.user);
                } else if (event === 'SIGNED_OUT') {
                    setState(prev => ({...EMPTY_STATE, settings: { ...EMPTY_STATE.settings, language: storedLang || 'pt-BR' }}));
                    setIsAuthLoading(false);
                }
            });

            return () => subscription.unsubscribe();
        }
    };

    initialize();
  }, []);

  // Carrega dados reais do banco de dados
  const loadRealData = async (authUser: any) => {
      setIsAuthLoading(true);
      setState(prev => ({ ...prev, isTransactionsLoading: true }));
      try {
          const dbData = await databaseService.fetchAllData();
          
          // Constrói objeto de usuário com dados do Auth + Banco
          const currentUser: User = {
              id: authUser.id,
              name: authUser.user_metadata?.full_name || authUser.user_metadata?.name || authUser.email?.split('@')[0] || 'Usuário',
              email: authUser.email || '',
              avatar: authUser.user_metadata?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(authUser.email)}&background=random&color=fff`,
              points: 0, // Será calculado ou vindo do DB
              role: 'ADMIN', // Padrão para o dono da conta
              permissions: { canManageTransactions: true, canViewReports: true }
          };

          if (dbData) {
              setState(prev => ({
                  ...prev,
                  ...dbData,
                  user: currentUser,
                  familyMembers: [currentUser], // Em app real, buscaria da tabela de membros
                  accounts: dbData.accounts || [],
                  transactions: dbData.transactions || [],
                  creditCards: dbData.creditCards || [],
                  goals: dbData.goals || [],
                  isLoading: false,
                  isTransactionsLoading: false
              }));
          } else {
              // Primeiro login ou falha no DB
              setState(prev => ({ ...prev, ...EMPTY_STATE, user: currentUser, isLoading: false, isTransactionsLoading: false }));
          }
      } catch (error) {
          console.error("Failed to load real data", error);
          // Fallback para estado vazio mas autenticado
          setState(prev => ({ ...prev, isLoading: false, isTransactionsLoading: false }));
      } finally {
          setIsAuthLoading(false);
      }
  };

  // Persistência (Backup Local para Configurações)
  useEffect(() => {
    if (IS_DEMO_MODE) {
      safeStorage.setItem('finance_app_state_v4', JSON.stringify(state));
    } else {
        const prefs = { settings: state.settings };
        safeStorage.setItem('finance_app_prefs', JSON.stringify(prefs));
    }
  }, [state]);

  // Aplicar Tema e Linguagem
  useEffect(() => {
    // Theme - com force update
    const html = document.documentElement;
    const currentTheme = state.settings.theme;
    console.log('useEffect Theme - Aplicando tema:', currentTheme);
    
    // Remove todas as classes de tema primeiro
    html.classList.remove('dark', 'light');
    document.body.classList.remove('dark');
    
    // Aplica a classe correta
    // Tailwind só reconhece 'dark' classe, não 'light'
    if (currentTheme === 'DARK') {
        console.log('Adicionando classe dark ao HTML');
        html.classList.add('dark');
        document.body.classList.add('dark');
    } else {
        console.log('Removendo classe dark do HTML (mantendo light como padrão)');
        // Tailwind defaults to light mode when 'dark' class is absent
    }
    
    console.log('Classes finais do HTML:', html.className);
  }, [state.settings.theme]);

  // Apply Language to i18n
  useEffect(() => {
    if (state.settings.language && state.settings.language !== i18n.language) {
        i18n.changeLanguage(state.settings.language);
    }
  }, [state.settings.language, i18n]);

  // --- LÓGICA DE FECHAMENTO AUTOMÁTICO DE FATURA ---
  useEffect(() => {
      if (state.creditCards.length === 0) return;

      const today = new Date();
      let newTransactions: Transaction[] = [];
      let cardsUpdated = false;

      state.creditCards.forEach(card => {
          const closingDay = card.closingDay;
          const currentYear = today.getFullYear();
          const currentMonth = today.getMonth();
          const currentDay = today.getDate();

          let lastClosedDate = new Date(currentYear, currentMonth, closingDay);
          if (currentDay < closingDay) {
              lastClosedDate = new Date(currentYear, currentMonth - 1, closingDay);
          }
          lastClosedDate.setHours(23, 59, 59, 999);

          let dueDate = new Date(lastClosedDate);
          if (card.dueDay > card.closingDay) {
              dueDate.setDate(card.dueDay); 
              if (dueDate < lastClosedDate) {
                  dueDate.setMonth(dueDate.getMonth() + 1);
              }
          } else {
              dueDate.setMonth(dueDate.getMonth() + 1);
              dueDate.setDate(card.dueDay);
          }
          const dueDateString = dueDate.toISOString().split('T')[0];

          const billExists = state.transactions.some(t => 
              t.description.startsWith(`Fatura ${card.name}`) && 
              t.date.startsWith(dueDateString) &&
              t.type === 'EXPENSE'
          );

          if (!billExists) {
              let prevPrevClosing = new Date(lastClosedDate);
              prevPrevClosing.setMonth(prevPrevClosing.getMonth() - 1);
              
              const invoiceExpenses = state.transactions.filter(t => 
                  t.creditCardId === card.id &&
                  t.type === 'EXPENSE' &&
                  new Date(t.date) > prevPrevClosing &&
                  new Date(t.date) <= lastClosedDate
              ).reduce((acc, t) => acc + t.amount, 0);

              if (invoiceExpenses > 0) {
                  const billTransaction: Transaction = {
                      id: crypto.randomUUID(),
                      description: `Fatura ${card.name}`,
                      amount: invoiceExpenses,
                      date: dueDate.toISOString(),
                      type: 'EXPENSE',
                      categoryId: 'bill',
                      accountId: card.linkedAccountId || state.accounts[0]?.id, 
                      userId: state.user?.id || 'system',
                      status: 'PENDING'
                  };
                  newTransactions.push(billTransaction);
                  
                  if (!IS_DEMO_MODE) {
                      databaseService.createTransaction(billTransaction);
                  }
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

  }, [state.creditCards, state.transactions.length]);


  // --- HELPER: GET DYNAMIC CARD STATS ---
  const getCardStats = (cardId: string) => {
      const card = state.creditCards.find(c => c.id === cardId);
      if (!card) return { openInvoiceAmount: 0, nextClosingDate: new Date(), nextDueDate: new Date() };

      const { prevCycleClosingDate, cycleClosingDate, cycleDueDate } = getCycleDates(card.closingDay, card.dueDay);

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


  // --- AUTH ACTIONS ---

  const login = async (type: 'DEMO' | 'GOOGLE' | 'EMAIL', data?: any) => {
     setIsAuthLoading(true);
     
     if (IS_DEMO_MODE) {
         // --- DEMO LOGIN ---
         const userToLogin = data || MOCK_USER;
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
     } else {
         // --- REAL LOGIN ---
         try {
             if (type === 'GOOGLE') {
                 console.log("Iniciando OAuth com Google...");
                 const { error } = await supabase.auth.signInWithOAuth({
                     provider: 'google',
                     options: {
                         redirectTo: window.location.origin, // Garante retorno para a raiz do domínio
                         queryParams: {
                             access_type: 'offline',
                             prompt: 'consent',
                         },
                     }
                 });
                 if (error) throw error;
                 // Não setamos isAuthLoading(false) aqui pois o redirecionamento acontecerá
             } else if (type === 'EMAIL') {
                 const { error } = await supabase.auth.signInWithOtp({
                     email: data.email,
                     options: {
                         emailRedirectTo: window.location.origin
                     }
                 });
                 if (error) throw error;
                 alert('Link mágico enviado para seu email!');
                 setIsAuthLoading(false);
             }
         } catch (error: any) {
             console.error("Login Error:", error);
             alert(`Erro ao fazer login: ${error.message}`);
             setIsAuthLoading(false);
         }
     }
  };

  const logout = async () => { 
      if (IS_DEMO_MODE) {
          setState(EMPTY_STATE);
      } else {
          await supabase.auth.signOut();
          setState(EMPTY_STATE);
      }
  };

  // ... (Other actions kept as is)

  const toggleBalanceVisibility = () => {
      setState(prev => ({ ...prev, settings: { ...prev.settings, isBalanceHidden: !prev.settings.isBalanceHidden } }));
  };

  const setTheme = (theme: 'LIGHT' | 'DARK') => {
      console.log('setTheme called with:', theme);
      setState(prev => {
          const newState = { ...prev, settings: { ...prev.settings, theme } };
          console.log('New state settings:', newState.settings);
          return newState;
      });
  };

  const setLanguage = (lang: AppLanguage) => {
      setState(prev => ({ ...prev, settings: { ...prev.settings, language: lang } }));
      // Side effect handled by useEffect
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

  // --- CRUD OPERATIONS ---
  
  const addTransaction = (txData: any, options: any) => {
      const newTx = { ...txData, id: crypto.randomUUID(), userId: state.user?.id || 'u1', status: options?.initialStatus || 'COMPLETED' };
      
      setState(prev => {
          let accs = [...prev.accounts];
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

      if (!IS_DEMO_MODE) {
          databaseService.createTransaction(newTx);
          if (newTx.status === 'COMPLETED' && !newTx.creditCardId) {
             const acc = state.accounts.find(a => a.id === newTx.accountId);
             if (acc) {
                 const newBal = acc.balance + (newTx.type === 'INCOME' ? newTx.amount : -newTx.amount);
                 databaseService.updateAccount({ ...acc, balance: newBal });
             }
          }
      }
  };

  const updateTransaction = (tx: Transaction) => {
      setState(p => ({...p, transactions: p.transactions.map(t => t.id === tx.id ? tx : t)}));
      if (!IS_DEMO_MODE) databaseService.updateTransaction(tx);
  };

  const addTransfer = (from: string, to: string, amount: number, desc: string, date: string) => addTransaction({description: desc, amount, type: 'TRANSFER', accountId: from, categoryId: 't', date}, {initialStatus: 'COMPLETED'});
  
  const addGoal = (g: any) => {
      const newGoal = {...g, id: crypto.randomUUID(), currentAmount: 0};
      setState(p => ({...p, goals: [...p.goals, newGoal]}));
      if (!IS_DEMO_MODE) databaseService.createGoal(newGoal);
  };

  const addAccount = (a: any) => {
      const newAcc = {...a, id: crypto.randomUUID()};
      setState(p => ({...p, accounts: [...p.accounts, newAcc]}));
      if (!IS_DEMO_MODE) databaseService.createAccount(newAcc);
  };
  
  const removeAccount = (accountId: string) => {
      setState(prev => ({
          ...prev,
          accounts: prev.accounts.filter(a => a.id !== accountId),
          transactions: prev.transactions.filter(t => t.accountId !== accountId)
      }));
      if (!IS_DEMO_MODE) databaseService.deleteAccount(accountId);
  };

  const addCreditCard = (c: any) => {
      const newCard = {...c, id: crypto.randomUUID(), currentInvoice: 0};
      setState(p => ({...p, creditCards: [...p.creditCards, newCard]}));
      if (!IS_DEMO_MODE) databaseService.createCard(newCard);
  };

  const updateAccount = (a: any) => {
      setState(p => ({...p, accounts: p.accounts.map(acc => acc.id === a.id ? a : acc)}));
      if (!IS_DEMO_MODE) databaseService.updateAccount(a);
  };

  const updateCreditCard = (c: any) => {
      setState(p => ({...p, creditCards: p.creditCards.map(cd => cd.id === c.id ? c : cd)}));
      if (!IS_DEMO_MODE) databaseService.updateCard(c);
  };
  
  const updateCategory = (c: any) => setState(p => ({...p, categories: p.categories.map(cat => cat.id === c.id ? c : cat)}));
  
  const addCategory = (c: any) => {
      const newCat = {...c, id: crypto.randomUUID()};
      setState(p => ({...p, categories: [...p.categories, newCat]}));
      if (!IS_DEMO_MODE) databaseService.createCategory(newCat);
  };

  const generateInviteLink = () => "https://unifinan.app/invite";
  const shareApp = () => "https://unifinan.app";
  const refreshData = () => {};
  
  const addGoalContribution = (goalId: string, amount: number, sourceAccountId: string, targetAccountId: string, date: string) => {
     addTransaction({ description: `Investimento em Meta`, amount, type: 'TRANSFER', accountId: sourceAccountId, categoryId: 'inv', date }, { initialStatus: 'COMPLETED' });
     setState(prev => ({
         ...prev,
         goals: prev.goals.map(g => g.id === goalId ? { ...g, currentAmount: g.currentAmount + amount } : g)
     }));
     if (!IS_DEMO_MODE) {
         const goal = state.goals.find(g => g.id === goalId);
         if (goal) databaseService.updateGoal({ ...goal, currentAmount: goal.currentAmount + amount });
     }
  }; 

  const toggleTransactionStatus = () => {};
  
  const payCreditCardInvoice = (cid: string, aid: string, amount: number, date: string) => {
       addTransaction({
           description: `Pagamento Fatura`,
           amount, 
           type: 'EXPENSE', 
           accountId: aid, 
           categoryId: 'pay', 
           date
       }, {initialStatus: 'COMPLETED'});
       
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
        ...state, isAuthLoading, isDemoMode: IS_DEMO_MODE, login, logout, generateInviteLink, shareApp, 
        addTransaction, updateTransaction, addTransfer, addGoalContribution, toggleTransactionStatus, 
        addGoal, addAccount, removeAccount, addCreditCard, updateCreditCard, payCreditCardInvoice, 
        addCategory, updateCategory, updateAccount, setSuggestedReward, refreshData,
        toggleBalanceVisibility, setTheme, setLanguage, updateDashboardLayout, connectOpenFinance, markNotificationAsRead,
        addMember, updateMember, removeMember, refreshMemberInvite, generateMemberAccessCode, activateMember,
        toggleBiometrics, unlockApp, updateNotificationPreferences,
        getCardStats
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
