
import { supabase } from '@shared/lib/supabase';
import { Account, Transaction, Category, Goal, CreditCard, AppState } from '@shared/types';
import { DEFAULT_CATEGORIES } from '@shared/config/constants';

// Helper to map DB snake_case to App camelCase
const mapTransactionFromDB = (t: any): Transaction => ({
    id: t.id,
    description: t.description,
    amount: Number(t.amount),
    date: t.date,
    type: t.type,
    status: t.status,
    categoryId: t.category_id,
    accountId: t.account_id,
    creditCardId: t.credit_card_id || undefined,
    userId: t.user_id,
    isRecurring: t.is_recurring,
    frequency: t.frequency,
    installmentCurrent: t.installment_current,
    installmentTotal: t.installment_total,
    goalId: t.goal_id,
    // Colunas da migracao supabase/migrations/20261117000000_*.sql (ausentes em bancos antigos: ficam undefined).
    toAccountId: t.to_account_id || undefined,
    parentTransactionId: t.parent_transaction_id || undefined,
    invoiceCardId: t.invoice_card_id || undefined,
    settledBills: t.settled_bills || undefined
});

const mapAccountFromDB = (a: any): Account => ({
    id: a.id,
    name: a.name,
    type: a.type,
    balance: Number(a.balance),
    bankProvider: a.bank_provider,
    openFinanceStatus: a.open_finance_status
});

const mapCardFromDB = (c: any): CreditCard => ({
    id: c.id,
    name: c.name,
    limit: Number(c.limit_amount),
    currentInvoice: 0, // Calculated dynamically in AppContext
    closingDay: c.closing_day,
    dueDay: c.due_day,
    color: c.color,
    linkedAccountId: c.linked_account_id
});

const mapCategoryFromDB = (c: any): Category => ({
    id: c.id,
    name: c.name,
    icon: c.icon,
    type: c.type,
    color: c.color,
    budgetLimit: c.budget_limit ? Number(c.budget_limit) : undefined
});

const mapGoalFromDB = (g: any): Goal => ({
    id: g.id,
    name: g.name,
    targetAmount: Number(g.target_amount),
    currentAmount: Number(g.current_amount),
    monthlyContribution: Number(g.monthly_contribution),
    deadline: g.deadline,
    icon: g.icon
});

// Id do usuario autenticado (fonte unica de user_id nas gravacoes).
const getUserId = async (): Promise<string | null> => {
    // getSession le a sessao em memoria/storage (sem ida ao servidor por transacao)
    try {
        const { data: { session } } = await supabase.auth.getSession();
        return session?.user?.id ?? null;
    } catch (error) {
        console.error('DB: falha ao ler a sessao', error);
        return null;
    }
};

export const databaseService = {
  async fetchAllData(): Promise<Partial<AppState> | null> {
    try {
        const { data: { user } } = await supabase.auth.getUser();
        // Sem usuario autenticado nao ha o que carregar (nunca usar um id ficticio).
        const userId = user?.id;
        if (!userId) return null;

        console.log("Fetching data for user:", userId);

        const [txs, accs, cards, cats, goals] = await Promise.all([
            supabase.from('transactions').select('*').eq('user_id', userId),
            supabase.from('accounts').select('*').eq('user_id', userId),
            supabase.from('credit_cards').select('*').eq('user_id', userId),
            supabase.from('categories').select('*').or(`user_id.eq.${userId},is_default.eq.true`),
            supabase.from('goals').select('*').eq('user_id', userId)
        ]);

        if (txs.error) console.error("Error fetching transactions:", txs.error);
        
        return {
            transactions: (txs.data || []).map(mapTransactionFromDB),
            accounts: (accs.data || []).map(mapAccountFromDB),
            creditCards: (cards.data || []).map(mapCardFromDB),
            // Padrao do app (ids c1..c6, sem linha no banco) sempre presentes + categorias do usuario.
            categories: [
                ...DEFAULT_CATEGORIES,
                ...(cats.data || []).map(mapCategoryFromDB).filter(c => !DEFAULT_CATEGORIES.some(d => d.id === c.id))
            ],
            goals: (goals.data || []).map(mapGoalFromDB)
        };
    } catch (error) {
        console.error("Critical DB Fetch Error:", error);
        return null;
    }
  },
  
  async createTransaction(t: Transaction) {
      const authId = await getUserId();
      const { error } = await supabase.from('transactions').insert({
          id: t.id,
          description: t.description,
          amount: t.amount,
          date: t.date,
          type: t.type,
          status: t.status,
          category_id: t.categoryId,
          account_id: t.accountId,
          credit_card_id: t.creditCardId,
          user_id: authId ?? t.userId,
          is_recurring: t.isRecurring,
          frequency: t.frequency,
          installment_current: t.installmentCurrent,
          installment_total: t.installmentTotal,
          goal_id: t.goalId,
          // `undefined` nao vai no JSON: so grava se o campo existe (exige a migracao aplicada)
          to_account_id: t.toAccountId,
          parent_transaction_id: t.parentTransactionId,
          invoice_card_id: t.invoiceCardId,
          settled_bills: t.settledBills
      });
      if (error) console.error("DB Create Transaction Error", error);
  },

  async updateTransaction(t: Transaction) {
      const { error } = await supabase.from('transactions').update({
          description: t.description,
          amount: t.amount,
          date: t.date,
          type: t.type,
          status: t.status,
          category_id: t.categoryId,
          account_id: t.accountId,
          credit_card_id: t.creditCardId,
          to_account_id: t.toAccountId,
          parent_transaction_id: t.parentTransactionId,
          invoice_card_id: t.invoiceCardId,
          settled_bills: t.settledBills
      }).eq('id', t.id);
      if (error) console.error("DB Update Transaction Error", error);
  },

  async deleteTransaction(id: string) {
      const { error } = await supabase.from('transactions').delete().eq('id', id);
      if (error) console.error("DB Delete Transaction Error", error);
  },

  async createAccount(a: Account) {
      const userId = await getUserId();
      if (!userId) { console.error('DB: sem usuario autenticado, gravacao ignorada'); return; }
      const { error } = await supabase.from('accounts').insert({
          id: a.id,
          name: a.name,
          type: a.type,
          balance: a.balance,
          bank_provider: a.bankProvider,
          user_id: userId
      });
      if (error) console.error("DB Create Account Error", error);
  },

  async updateAccount(a: Account) {
      const { error } = await supabase.from('accounts').update({
          name: a.name,
          type: a.type,
          balance: a.balance,
          bank_provider: a.bankProvider
      }).eq('id', a.id);
      if (error) console.error("DB Update Account Error", error);
  },

  async deleteAccount(id: string) {
      const { error } = await supabase.from('accounts').delete().eq('id', id);
      if (error) console.error("DB Delete Account Error", error);
  },
  
  async createCard(c: CreditCard) {
      const userId = await getUserId();
      if (!userId) { console.error('DB: sem usuario autenticado, gravacao ignorada'); return; }
      const { error } = await supabase.from('credit_cards').insert({
          id: c.id,
          name: c.name,
          limit_amount: c.limit,
          closing_day: c.closingDay,
          due_day: c.dueDay,
          color: c.color,
          linked_account_id: c.linkedAccountId,
          user_id: userId
      });
      if (error) console.error("DB Create Card Error", error);
  },

  async updateCard(c: CreditCard) {
      const { error } = await supabase.from('credit_cards').update({
          name: c.name,
          limit_amount: c.limit,
          closing_day: c.closingDay,
          due_day: c.dueDay,
          color: c.color,
          linked_account_id: c.linkedAccountId
      }).eq('id', c.id);
      if (error) console.error("DB Update Card Error", error);
  },
  
  async createGoal(g: Goal) {
      const userId = await getUserId();
      if (!userId) { console.error('DB: sem usuario autenticado, gravacao ignorada'); return; }
      const { error } = await supabase.from('goals').insert({
          id: g.id,
          name: g.name,
          target_amount: g.targetAmount,
          current_amount: g.currentAmount,
          monthly_contribution: g.monthlyContribution,
          deadline: g.deadline,
          icon: g.icon,
          user_id: userId
      });
      if (error) console.error("DB Create Goal Error", error);
  },

  async updateGoal(g: Goal) {
      const { error } = await supabase.from('goals').update({
        name: g.name,
        target_amount: g.targetAmount,
        current_amount: g.currentAmount,
        monthly_contribution: g.monthlyContribution,
        deadline: g.deadline,
        icon: g.icon
      }).eq('id', g.id);
      if (error) console.error("DB Update Goal Error", error);
  },

  async deleteGoal(id: string) {
      const { error } = await supabase.from('goals').delete().eq('id', id);
      if (error) console.error("DB Delete Goal Error", error);
  },
  
  async createCategory(c: Category) {
      const userId = await getUserId();
      if (!userId) { console.error('DB: sem usuario autenticado, gravacao ignorada'); return; }
      const { error } = await supabase.from('categories').insert({
          id: c.id,
          name: c.name,
          icon: c.icon,
          type: c.type,
          color: c.color,
          budget_limit: c.budgetLimit ?? null,
          user_id: userId,
          is_default: false
      });
      if (error) console.error("DB Create Category Error", error);
  },

  async updateCategory(c: Category) {
      const { error } = await supabase.from('categories').update({
          name: c.name,
          icon: c.icon,
          type: c.type,
          color: c.color,
          budget_limit: c.budgetLimit ?? null
      }).eq('id', c.id);
      if (error) console.error("DB Update Category Error", error);
  },

  /** Devolve true so se uma linha do proprio usuario foi removida (categoria padrao/inexistente => false). */
  async deleteCategory(id: string): Promise<boolean> {
      const userId = await getUserId();
      if (!userId) return false;
      const { data, error } = await supabase.from('categories').delete().eq('id', id).eq('user_id', userId).select('id');
      if (error) { console.error("DB Delete Category Error", error); return false; }
      return (data || []).length > 0;
  }
};
