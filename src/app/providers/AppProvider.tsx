
import React, { createContext, useContext, useState, useEffect, useRef, useMemo, ReactNode } from 'react';
import { AppState, Transaction, Goal, Account, Category, TransactionOptions, CreditCard, User, AppSettings, DashboardCardType, NotificationSchedule, AppLanguage, ThemeSetting, TransactionStatus } from '@shared/types';
import { EMPTY_STATE, DEFAULT_CATEGORIES, INITIAL_STATE, MOCK_USER } from '@shared/config/constants';
import { supabase } from '@shared/lib/supabase';
import { databaseService } from '@shared/api/databaseService';
import { getCycleDates } from '@shared/utils/dateUtils';
import { normalizeStoredDate } from '@shared/lib/date';
import { normalizeTheme, resolveSavedTheme } from '@shared/lib/theme';
import {
  computeInvoiceBills, deriveGamification, expandRecurrence, openInvoiceAmount,
  replaceInBalances, settleInvoices, reopenInvoices, isInvoicePayment, isAdjustment, purgeAccount, goalDeltas, round2
} from '@shared/lib/finance';
import { useTranslation } from 'react-i18next';

// Modo Demo (LocalStorage) quando VITE_IS_DEMO_MODE=true; caso contrario, modo real (Supabase)
const IS_DEMO_MODE = import.meta.env.VITE_IS_DEMO_MODE === 'true';
const SKIP_LOGIN = import.meta.env.VITE_SKIP_LOGIN === 'true';

const STATE_KEY = 'finance_app_state_v4';
const PREFS_KEY = 'finance_app_prefs';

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

// --- Migracao defensiva de dados salvos ---------------------------------------------------

const normalizeTransactions = (txs: unknown): Transaction[] =>
  Array.isArray(txs) ? txs.map((t: Transaction) => ({ ...t, date: normalizeStoredDate(t.date) })) : [];

/** Mescla configuracoes salvas (qualquer versao) sobre os padroes. */
const mergeSettings = (saved: Partial<AppSettings> | undefined, language: AppLanguage): AppSettings => {
  const legacyTheme = safeStorage.getItem('theme'); // chave do antigo useTheme
  return {
    ...INITIAL_STATE.settings,
    ...saved,
    language,
    theme: resolveSavedTheme(saved?.theme, legacyTheme, INITIAL_STATE.settings.theme)
  };
};

type TransactionInput = Omit<Transaction, 'id' | 'userId' | 'status'> & { status?: TransactionStatus };

interface AppContextType extends AppState {
  isDemoMode: boolean;
  login: (type: 'DEMO' | 'GOOGLE' | 'EMAIL', data?: any) => Promise<void>;
  logout: () => void;
  isAuthLoading: boolean;
  generateInviteLink: () => string;
  shareApp: () => string;

  // Data Actions
  /** Cria a transacao e, se `options.recurrence` estiver ativo, as parcelas/ocorrencias futuras (amount = TOTAL em parcelado). */
  addTransaction: (transaction: TransactionInput, options?: TransactionOptions) => void;
  /** Substitui a transacao e recalcula os saldos (reverte o efeito antigo, aplica o novo). */
  updateTransaction: (transaction: Transaction) => void;
  /** Exclui e reverte o saldo. scope 'SERIES' apaga todas as parcelas/ocorrencias da mesma serie. */
  deleteTransaction: (transactionId: string, scope?: 'ONE' | 'SERIES') => void;
  /** Debita `fromAccountId` e credita `toAccountId` (campo `toAccountId` da transacao TRANSFER). */
  addTransfer: (fromAccountId: string, toAccountId: string, amount: number, description: string, date: string, options?: TransactionOptions) => void;
  addGoalContribution: (goalId: string, amount: number, sourceAccountId: string, targetAccountId: string, date: string) => void;
  /** Alterna PENDING/COMPLETED (ajusta o saldo). `date` e ignorado (legado). */
  toggleTransactionStatus: (transactionId: string, date?: string) => void;
  addGoal: (goal: Omit<Goal, 'id' | 'currentAmount'>) => void;
  /** Edita nome/alvo/aporte mensal/prazo/icone da meta (o valor guardado so muda por aportes). */
  updateGoal: (_goal: Goal) => void;
  /** Exclui a meta; aportes ja feitos continuam como transferencias entre contas. */
  removeGoal: (_goalId: string) => void;
  addAccount: (account: Omit<Account, 'id'>) => void;
  removeAccount: (accountId: string) => void;
  addCreditCard: (card: Omit<CreditCard, 'id' | 'currentInvoice'>) => void;
  updateCreditCard: (card: CreditCard) => void;
  /** Registra o pagamento (saida da conta) e baixa as faturas pendentes DO CARTAO, da mais antiga para a mais nova. */
  payCreditCardInvoice: (cardId: string, accountId: string, amount: number, date: string) => void;
  addCategory: (category: Omit<Category, 'id'>) => void;
  updateCategory: (category: Category) => void;
  /** Resolve false se nao conseguiu excluir (o estado local e revertido). */
  deleteCategory: (categoryId: string) => Promise<boolean>;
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
  /** Preferencia de tema (fonte unica). Use `useTheme()` nos componentes. */
  setTheme: (theme: ThemeSetting) => void;
  /** Tema efetivo ('light' | 'dark'), com 'system' ja resolvido. */
  resolvedTheme: 'light' | 'dark';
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
  const [systemDark, setSystemDark] = useState(() =>
    typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
  );
  const { i18n } = useTranslation();

  // Estado "mais recente" para que acoes encadeadas no mesmo tick enxerguem o resultado das anteriores
  // e para calcular efeitos colaterais (Supabase) sem depender de closures velhas.
  const stateRef = useRef<AppState>(state);
  useEffect(() => { stateRef.current = state; }, [state]);

  // So persiste depois de hidratar do localStorage. Sem isso, no StrictMode (dev) o efeito de
  // persistencia gravava o estado inicial vazio entre a 1a e a 2a execucao da hidratacao.
  const hydratedRef = useRef(false);

  const update = (fn: (prev: AppState) => AppState): AppState => {
      const next = fn(stateRef.current);
      stateRef.current = next;
      setState(next);
      return next;
  };

  // --- INITIALIZATION & AUTH LISTENER ---
  useEffect(() => {
    let unsubscribe: (() => void) | undefined;

    const initialize = async () => {
        setIsAuthLoading(true);

        const storedLang = (safeStorage.getItem('i18nextLng') as AppLanguage | null) || 'pt-BR';

        if (IS_DEMO_MODE) {
            // MODO DEMO: Carregar do LocalStorage
            const localData = safeStorage.getItem(STATE_KEY);
            let loaded: AppState = { ...INITIAL_STATE, isLoading: false, settings: mergeSettings(undefined, storedLang) };
            if (localData) {
                try {
                    const parsed = JSON.parse(localData);
                    loaded = {
                        ...INITIAL_STATE,
                        ...parsed,
                        categories: Array.isArray(parsed.categories) ? parsed.categories : DEFAULT_CATEGORIES,
                        transactions: normalizeTransactions(parsed.transactions),
                        isLoading: false,
                        settings: mergeSettings(parsed.settings, storedLang)
                    };
                } catch (e) {
                    console.warn('Estado local invalido, usando padrao:', e);
                }
            }

            // Auto-login se SKIP_LOGIN estiver ativado
            if (SKIP_LOGIN) {
                loaded = { ...loaded, user: MOCK_USER, familyMembers: loaded.familyMembers.length ? loaded.familyMembers : [MOCK_USER] };
            }

            stateRef.current = loaded;
            hydratedRef.current = true;
            setState(loaded);
            setIsAuthLoading(false);
        } else {
            // MODO REAL: preferencias locais + sessao Supabase
            let prefs: Partial<AppSettings> | undefined;
            try { prefs = JSON.parse(safeStorage.getItem(PREFS_KEY) || 'null')?.settings; } catch { prefs = undefined; }
            const settings = mergeSettings(prefs, storedLang);
            const empty: AppState = { ...EMPTY_STATE, settings };
            update(() => empty);
            hydratedRef.current = true;

            const { data: { session } } = await supabase.auth.getSession();

            if (session?.user) {
                await loadRealData(session.user);
            } else {
                setIsAuthLoading(false);
            }

            // Ouvir mudancas na autenticacao (Login, Logout, Token Refresh)
            const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
                if (event === 'SIGNED_IN' && session?.user) {
                    await loadRealData(session.user);
                } else if (event === 'SIGNED_OUT') {
                    update(prev => ({ ...EMPTY_STATE, settings: prev.settings }));
                    setIsAuthLoading(false);
                }
            });
            unsubscribe = () => subscription.unsubscribe();
        }
    };

    initialize();
    return () => unsubscribe?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Carrega dados reais do banco de dados
  const loadRealData = async (authUser: any) => {
      setIsAuthLoading(true);
      update(prev => ({ ...prev, isTransactionsLoading: true }));
      try {
          const dbData = await databaseService.fetchAllData();

          // Constroi objeto de usuario com dados do Auth + Banco
          const currentUser: User = {
              id: authUser.id,
              name: authUser.user_metadata?.full_name || authUser.user_metadata?.name || authUser.email?.split('@')[0] || 'Usuário',
              email: authUser.email || '',
              avatar: authUser.user_metadata?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(authUser.email)}&background=random&color=fff`,
              points: 0,
              role: 'ADMIN', // Padrao para o dono da conta
              permissions: { canManageTransactions: true, canViewReports: true }
          };

          if (dbData) {
              update(prev => ({
                  ...prev,
                  ...dbData,
                  user: currentUser,
                  familyMembers: [currentUser], // Em app real, buscaria da tabela de membros
                  accounts: dbData.accounts || [],
                  transactions: normalizeTransactions(dbData.transactions),
                  creditCards: dbData.creditCards || [],
                  goals: dbData.goals || [],
                  isLoading: false,
                  isTransactionsLoading: false
              }));
          } else {
              // Primeiro login ou falha no DB
              update(prev => ({ ...EMPTY_STATE, settings: prev.settings, user: currentUser, familyMembers: [currentUser], isLoading: false, isTransactionsLoading: false }));
          }
      } catch (error) {
          console.error("Failed to load real data", error);
          update(prev => ({ ...prev, isLoading: false, isTransactionsLoading: false }));
      } finally {
          setIsAuthLoading(false);
      }
  };

  // Persistencia (demo: estado completo; real: so preferencias)
  useEffect(() => {
    if (!hydratedRef.current) return;
    // stateRef.current: na 1a execucao pos-hidratacao `state` ainda e o inicial (closure da render anterior).
    const current = stateRef.current;
    if (IS_DEMO_MODE) {
      safeStorage.setItem(STATE_KEY, JSON.stringify(current));
    } else {
      safeStorage.setItem(PREFS_KEY, JSON.stringify({ settings: current.settings }));
    }
  }, [state]);

  // --- TEMA (fonte unica: settings.theme = 'light' | 'dark' | 'system') ---
  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const resolvedTheme: 'light' | 'dark' = state.settings.theme === 'system' ? (systemDark ? 'dark' : 'light') : state.settings.theme;

  useEffect(() => {
    const html = document.documentElement;
    html.classList.toggle('dark', resolvedTheme === 'dark');
    html.style.colorScheme = resolvedTheme;
  }, [resolvedTheme]);

  // Apply Language to i18n
  useEffect(() => {
    if (state.settings.language && state.settings.language !== i18n.language) {
        i18n.changeLanguage(state.settings.language);
    }
  }, [state.settings.language, i18n]);

  // --- Persistencia no Supabase dos saldos alterados ---
  const persistAccountDiff = (before: Account[], after: Account[]) => {
      if (IS_DEMO_MODE) return;
      after.forEach(acc => {
          const old = before.find(a => a.id === acc.id);
          if (old && old.balance !== acc.balance) databaseService.updateAccount(acc);
      });
  };

  // Faturas alteradas por pagamento/estorno (exceto a transacao `exceptId`, ja gravada)
  const persistBillDiff = (before: Transaction[], after: Transaction[], exceptId?: string) => {
      if (IS_DEMO_MODE) return;
      const old = new Map(before.map(t => [t.id, t]));
      after.forEach(t => { if (t.id !== exceptId && old.get(t.id) && old.get(t.id) !== t) databaseService.updateTransaction(t); });
  };

  // --- FECHAMENTO AUTOMATICO DE FATURA ---
  useEffect(() => {
      if (state.creditCards.length === 0) return;
      const bills = computeInvoiceBills(state.creditCards, state.transactions, state.accounts, state.user?.id || 'system');
      if (bills.length === 0) return;
      update(prev => ({ ...prev, transactions: [...bills, ...prev.transactions] }));
      if (!IS_DEMO_MODE) bills.forEach(b => databaseService.createTransaction(b));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.creditCards, state.transactions]);

  // --- HELPER: GET DYNAMIC CARD STATS ---
  const getCardStats = (cardId: string) => {
      const card = state.creditCards.find(c => c.id === cardId);
      if (!card) return { openInvoiceAmount: 0, nextClosingDate: new Date(), nextDueDate: new Date() };

      const { prevCycleClosingDate, cycleClosingDate, cycleDueDate } = getCycleDates(card.closingDay, card.dueDay);

      return {
          // Com limite superior: compras de ciclos futuros (parcelas) nao entram na fatura aberta
          openInvoiceAmount: openInvoiceAmount(cardId, state.transactions, prevCycleClosingDate, cycleClosingDate),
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
         update(prev => {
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
                 const { error } = await supabase.auth.signInWithOAuth({
                     provider: 'google',
                     options: {
                         redirectTo: window.location.origin, // Garante retorno para a raiz do dominio
                         queryParams: {
                             access_type: 'offline',
                             prompt: 'consent',
                         },
                     }
                 });
                 if (error) throw error;
                 // Nao setamos isAuthLoading(false) aqui pois o redirecionamento acontecera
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
          // Demo: so encerra a sessao. Os dados (contas, transacoes...) ficam no localStorage.
          update(prev => ({ ...prev, user: null }));
      } else {
          await supabase.auth.signOut();
          update(prev => ({ ...EMPTY_STATE, settings: prev.settings }));
      }
  };

  // --- SETTINGS ---

  const toggleBalanceVisibility = () => {
      update(prev => ({ ...prev, settings: { ...prev.settings, isBalanceHidden: !prev.settings.isBalanceHidden } }));
  };

  const setTheme = (theme: ThemeSetting) => {
      update(prev => ({ ...prev, settings: { ...prev.settings, theme: normalizeTheme(theme, prev.settings.theme) } }));
  };

  const setLanguage = (lang: AppLanguage) => {
      update(prev => ({ ...prev, settings: { ...prev.settings, language: lang } }));
      // Side effect handled by useEffect
  };

  const updateDashboardLayout = (layout: DashboardCardType[]) => {
      update(prev => ({ ...prev, settings: { ...prev.settings, dashboardLayout: layout } }));
  };

  const updateNotificationPreferences = (schedule: Partial<NotificationSchedule>) => {
    update(prev => ({ ...prev, settings: { ...prev.settings, notificationSchedule: { ...prev.settings.notificationSchedule, ...schedule } } }));
  };

  const connectOpenFinance = (_providerId: string, accountId: string) => {
      update(prev => ({
          ...prev,
          accounts: prev.accounts.map(a => a.id === accountId ? { ...a, openFinanceStatus: 'ACTIVE' } : a),
          creditCards: prev.creditCards.map(c => c.id === accountId ? { ...c, openFinanceStatus: 'ACTIVE' } : c),
          settings: { ...prev.settings, openFinance: { enabled: true, provider: 'BELVO' } }
      }));
  };

  const toggleBiometrics = () => {
      update(prev => ({ ...prev, settings: { ...prev.settings, security: { ...prev.settings.security, biometricsEnabled: !prev.settings.security.biometricsEnabled } } }));
  };

  const unlockApp = (pin: string): boolean => { return pin === state.settings.security.pin; };

  const markNotificationAsRead = (id: string) => {
      update(prev => ({ ...prev, notifications: prev.notifications.map(n => n.id === id ? { ...n, read: true } : n) }));
  };

  // --- MEMBER MANAGEMENT ---
  const addMember = (memberData: Omit<User, 'id' | 'points' | 'avatar'>) => {
      const inviteToken = crypto.randomUUID().split('-')[0];
      const inviteExpiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
      const newMember: User = { ...memberData, id: crypto.randomUUID(), points: 0, avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(memberData.name)}&background=random&color=fff`, status: 'PENDING', inviteToken, inviteExpiresAt };
      update(prev => ({ ...prev, familyMembers: [...prev.familyMembers, newMember] }));
  };

  const refreshMemberInvite = (memberId: string) => {
      const inviteToken = crypto.randomUUID().split('-')[0];
      const inviteExpiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
      update(prev => ({ ...prev, familyMembers: prev.familyMembers.map(m => m.id === memberId ? { ...m, inviteToken, inviteExpiresAt, accessCode: undefined } : m) }));
  };

  const generateMemberAccessCode = (memberId: string) => {
      const accessCode = Math.floor(100000 + Math.random() * 900000).toString();
      update(prev => ({ ...prev, familyMembers: prev.familyMembers.map(m => m.id === memberId ? { ...m, accessCode } : m) }));
  };

  const activateMember = (memberId: string) => {
      update(prev => ({
          ...prev,
          familyMembers: prev.familyMembers.map(m => m.id === memberId ? { ...m, status: 'ACTIVE', inviteToken: undefined, inviteExpiresAt: undefined, accessCode: undefined } : m),
          user: prev.user?.id === memberId ? { ...prev.user, status: 'ACTIVE', inviteToken: undefined, inviteExpiresAt: undefined, accessCode: undefined } : prev.user
      }));
  };

  const updateMember = (updatedMember: User) => {
      update(prev => ({ ...prev, user: prev.user?.id === updatedMember.id ? updatedMember : prev.user, familyMembers: prev.familyMembers.map(m => m.id === updatedMember.id ? updatedMember : m) }));
  };

  const removeMember = (memberId: string) => {
      update(prev => ({ ...prev, familyMembers: prev.familyMembers.filter(m => m.id !== memberId) }));
  };

  // --- TRANSACOES ---

  /** Insere transacoes ja prontas: ajusta saldos (so as COMPLETED), soma pontos e grava no Supabase. */
  const insertTransactions = (txs: Transaction[], points = 10) => {
      const before = stateRef.current.accounts;
      const next = update(prev => ({
          ...prev,
          transactions: [...txs, ...prev.transactions],
          accounts: txs.reduce((accs, t) => replaceInBalances(accs, null, t), prev.accounts),
          gamification: { ...prev.gamification, totalPoints: prev.gamification.totalPoints + points }
      }));
      if (!IS_DEMO_MODE) {
          txs.forEach(t => databaseService.createTransaction(t));
          persistAccountDiff(before, next.accounts);
      }
  };

  const addTransaction = (txData: TransactionInput, options?: TransactionOptions) => {
      const isCard = !!txData.creditCardId;
      const base: Transaction = {
          ...txData,
          id: crypto.randomUUID(),
          userId: stateRef.current.user?.id || MOCK_USER.id,
          // Compra no cartao nunca depende de "efetivar": a saida de caixa e o pagamento da fatura
          status: isCard ? 'COMPLETED' : (options?.initialStatus || txData.status || 'COMPLETED'),
          goalId: options?.goalId ?? txData.goalId
      };
      // Ajuste de saldo nao pontua (evita subir de nivel mexendo no saldo)
      insertTransactions(expandRecurrence(base, options), isAdjustment(base) ? 0 : 10);
  };

  const updateTransaction = (tx: Transaction) => {
      const prevState = stateRef.current;
      const old = prevState.transactions.find(t => t.id === tx.id) || null;

      const goalDelta = goalDeltas(old, tx);

      const next = update(prev => {
          let stored = tx;
          let txs = prev.transactions;
          // Pagamento de fatura revertido reabre as faturas que ele baixou; ao efetivar de novo, baixa de novo
          if (old && isInvoicePayment(old) && old.status === 'COMPLETED' && tx.status !== 'COMPLETED') {
              txs = reopenInvoices(txs, old.settledBills);
              stored = { ...tx, settledBills: undefined };
          } else if (old && isInvoicePayment(old) && old.status !== 'COMPLETED' && tx.status === 'COMPLETED' && tx.invoiceCardId) {
              const r = settleInvoices(txs, prev.creditCards, tx.invoiceCardId, tx.amount);
              txs = r.transactions;
              stored = { ...tx, settledBills: r.settled };
          }
          return {
              ...prev,
              transactions: txs.map(t => t.id === tx.id ? stored : t),
              accounts: replaceInBalances(prev.accounts, old, stored),
              goals: prev.goals.map(g => {
                  const d = goalDelta.get(g.id);
                  return d ? { ...g, currentAmount: Math.max(0, round2(g.currentAmount + d)) } : g;
              })
          };
      });
      if (!IS_DEMO_MODE) {
          databaseService.updateTransaction(tx);
          persistAccountDiff(prevState.accounts, next.accounts);
          persistBillDiff(prevState.transactions, next.transactions, tx.id);
          next.goals.forEach((g, i) => { if (g !== prevState.goals[i]) databaseService.updateGoal(g); });
      }
  };

  const deleteTransaction = (transactionId: string, scope: 'ONE' | 'SERIES' = 'ONE') => {
      const prevState = stateRef.current;
      const target = prevState.transactions.find(t => t.id === transactionId);
      if (!target) return;
      const removed = scope === 'SERIES' && target.parentTransactionId
          ? prevState.transactions.filter(t => t.parentTransactionId === target.parentTransactionId)
          : [target];
      const removedIds = new Set(removed.map(t => t.id));
      const goalBack = new Map<string, number>();
      removed.forEach(t => {
          if (t.goalId && t.status === 'COMPLETED') goalBack.set(t.goalId, (goalBack.get(t.goalId) || 0) + t.amount);
      });

      const next = update(prev => ({
          ...prev,
          transactions: removed
              .filter(t => isInvoicePayment(t) && t.status === 'COMPLETED')
              .reduce((acc, t) => reopenInvoices(acc, t.settledBills), prev.transactions)
              .filter(t => !removedIds.has(t.id)),
          accounts: removed.reduce((accs, t) => replaceInBalances(accs, t, null), prev.accounts),
          goals: prev.goals.map(g => goalBack.has(g.id) ? { ...g, currentAmount: Math.max(0, round2(g.currentAmount - (goalBack.get(g.id) || 0))) } : g)
      }));
      if (!IS_DEMO_MODE) {
          removed.forEach(t => databaseService.deleteTransaction(t.id));
          persistBillDiff(prevState.transactions, next.transactions);
          persistAccountDiff(prevState.accounts, next.accounts);
          next.goals.forEach(g => { if (goalBack.has(g.id)) databaseService.updateGoal(g); });
      }
  };

  const toggleTransactionStatus = (transactionId: string) => {
      const tx = stateRef.current.transactions.find(t => t.id === transactionId);
      if (!tx) return;
      updateTransaction({ ...tx, status: tx.status === 'COMPLETED' ? 'PENDING' : 'COMPLETED', paidAt: tx.status === 'COMPLETED' ? undefined : new Date().toISOString() });
  };

  const addTransfer = (from: string, to: string, amount: number, desc: string, date: string, options?: TransactionOptions) => {
      if (!from || !to || from === to) return;
      addTransaction({
          description: desc || 'Transferência',
          amount,
          type: 'TRANSFER',
          accountId: from,
          toAccountId: to,
          categoryId: 't',
          date
      }, { ...options, initialStatus: options?.initialStatus || 'COMPLETED' });
  };

  const addGoalContribution = (goalId: string, amount: number, sourceAccountId: string, targetAccountId: string, date: string) => {
      const goal = stateRef.current.goals.find(g => g.id === goalId);
      if (!goal) return;
      const tx: Transaction = {
          id: crypto.randomUUID(),
          description: 'Investimento em Meta',
          amount,
          type: 'TRANSFER',
          accountId: sourceAccountId,
          // Credita a conta destino (B28); se for a mesma conta, nao ha movimento entre contas
          toAccountId: targetAccountId && targetAccountId !== sourceAccountId ? targetAccountId : undefined,
          categoryId: 'inv',
          date,
          userId: stateRef.current.user?.id || MOCK_USER.id,
          status: 'COMPLETED',
          goalId
      };
      insertTransactions([tx]);
      const updated = { ...goal, currentAmount: round2(goal.currentAmount + amount) };
      update(prev => ({ ...prev, goals: prev.goals.map(g => g.id === goalId ? updated : g) }));
      if (!IS_DEMO_MODE) databaseService.updateGoal(updated);
  };

  const payCreditCardInvoice = (cardId: string, accountId: string, amount: number, date: string) => {
      const card = stateRef.current.creditCards.find(c => c.id === cardId);
      // Baixa so as faturas deste cartao (B13): a quitada vira COMPLETED; a parcial tem o valor reduzido.
      // O log vai no pagamento para que excluir/reverter o pagamento reabra as faturas.
      const { transactions: settledTxs, settled } = settleInvoices(stateRef.current.transactions, stateRef.current.creditCards, cardId, amount);
      const before = stateRef.current.transactions;
      update(prev => ({ ...prev, transactions: settledTxs }));
      persistBillDiff(before, settledTxs);
      insertTransactions([{
          id: crypto.randomUUID(),
          description: `Pagamento Fatura${card ? ` ${card.name}` : ''}`,
          amount,
          type: 'EXPENSE',
          accountId,
          categoryId: 'pay',
          invoiceCardId: cardId,
          settledBills: settled,
          date,
          userId: stateRef.current.user?.id || MOCK_USER.id,
          status: 'COMPLETED'
      }]);
  };

  // --- CRUD ---

  const addGoal = (g: Omit<Goal, 'id' | 'currentAmount'>) => {
      const newGoal: Goal = { ...g, id: crypto.randomUUID(), currentAmount: 0 };
      update(p => ({ ...p, goals: [...p.goals, newGoal] }));
      if (!IS_DEMO_MODE) databaseService.createGoal(newGoal);
  };

  const updateGoal = (g: Goal) => {
      update(p => ({ ...p, goals: p.goals.map(x => x.id === g.id ? g : x) }));
      if (!IS_DEMO_MODE) databaseService.updateGoal(g);
  };

  const removeGoal = (goalId: string) => {
      update(p => ({ ...p, goals: p.goals.filter(x => x.id !== goalId) }));
      if (!IS_DEMO_MODE) databaseService.deleteGoal(goalId);
  };

  const addAccount = (a: Omit<Account, 'id'>) => {
      const newAcc: Account = { ...a, id: crypto.randomUUID() };
      update(p => ({ ...p, accounts: [...p.accounts, newAcc] }));
      if (!IS_DEMO_MODE) databaseService.createAccount(newAcc);
  };

  const removeAccount = (accountId: string) => {
      const prevState = stateRef.current;
      const next = update(prev => {
          const r = purgeAccount(prev.transactions, prev.goals, accountId);
          return { ...prev, accounts: prev.accounts.filter(a => a.id !== accountId), transactions: r.transactions, goals: r.goals };
      });
      if (!IS_DEMO_MODE) {
          persistBillDiff(prevState.transactions, next.transactions);
          next.goals.forEach((g, i) => { if (g !== prevState.goals[i]) databaseService.updateGoal(g); });
          databaseService.deleteAccount(accountId);
      }
  };

  const addCreditCard = (c: Omit<CreditCard, 'id' | 'currentInvoice'>) => {
      const newCard: CreditCard = { ...c, id: crypto.randomUUID(), currentInvoice: 0 };
      update(p => ({ ...p, creditCards: [...p.creditCards, newCard] }));
      if (!IS_DEMO_MODE) databaseService.createCard(newCard);
  };

  const updateAccount = (a: Account) => {
      update(p => ({ ...p, accounts: p.accounts.map(acc => acc.id === a.id ? a : acc) }));
      if (!IS_DEMO_MODE) databaseService.updateAccount(a);
  };

  const updateCreditCard = (c: CreditCard) => {
      update(p => ({ ...p, creditCards: p.creditCards.map(cd => cd.id === c.id ? c : cd) }));
      if (!IS_DEMO_MODE) databaseService.updateCard(c);
  };

  // Categorias/orcamentos: demo persiste o estado inteiro; real grava no Supabase (B20)
  const updateCategory = (c: Category) => {
      update(p => ({ ...p, categories: p.categories.map(cat => cat.id === c.id ? c : cat) }));
      if (!IS_DEMO_MODE) databaseService.updateCategory(c);
  };

  const addCategory = (c: Omit<Category, 'id'>) => {
      const newCat: Category = { ...c, id: crypto.randomUUID() };
      update(p => ({ ...p, categories: [...p.categories, newCat] }));
      if (!IS_DEMO_MODE) databaseService.createCategory(newCat);
  };

  /** Remove a categoria; a UI so oferece quando nenhum lancamento a usa. No modo real reverte se o banco recusar. */
  const deleteCategory = async (id: string): Promise<boolean> => {
      const removed = stateRef.current.categories.find(cat => cat.id === id);
      if (!removed) return false;
      update(p => ({ ...p, categories: p.categories.filter(cat => cat.id !== id) }));
      if (IS_DEMO_MODE) return true;
      const ok = await databaseService.deleteCategory(id);
      if (!ok) update(p => ({ ...p, categories: p.categories.some(cat => cat.id === id) ? p.categories : [...p.categories, removed] }));
      return ok;
  };

  const generateInviteLink = () => "https://unifinan.app/invite";
  const shareApp = () => "https://unifinan.app";
  const refreshData = () => {};

  const setSuggestedReward = (r: string) => update(p => ({ ...p, gamification: { ...p.gamification, suggestedReward: r } }));

  // --- VALORES DERIVADOS (nunca gravados a mao) ---
  const gamification = useMemo(
    () => deriveGamification(state.gamification, state.transactions, state.goals),
    [state.gamification, state.transactions, state.goals]
  );

  // `currentInvoice` (antes sempre 0) agora reflete a fatura aberta calculada
  const creditCards = useMemo(() => state.creditCards.map(card => {
      const { prevCycleClosingDate, cycleClosingDate } = getCycleDates(card.closingDay, card.dueDay);
      return { ...card, currentInvoice: openInvoiceAmount(card.id, state.transactions, prevCycleClosingDate, cycleClosingDate) };
  }), [state.creditCards, state.transactions]);

  // Nivel unico: o header e as telas leem o mesmo valor
  const user = useMemo(
    () => state.user ? { ...state.user, points: gamification.totalPoints } : null,
    [state.user, gamification.totalPoints]
  );

  return (
    <AppContext.Provider value={{
        ...state, user, creditCards, gamification, isAuthLoading, isDemoMode: IS_DEMO_MODE, login, logout, generateInviteLink, shareApp,
        addTransaction, updateTransaction, deleteTransaction, addTransfer, addGoalContribution, toggleTransactionStatus,
        addGoal, updateGoal, removeGoal, addAccount, removeAccount, addCreditCard, updateCreditCard, payCreditCardInvoice,
        addCategory, updateCategory, deleteCategory, updateAccount, setSuggestedReward, refreshData,
        toggleBalanceVisibility, setTheme, resolvedTheme, setLanguage, updateDashboardLayout, connectOpenFinance, markNotificationAsRead,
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
