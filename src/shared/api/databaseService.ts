
import { supabase } from '@shared/lib/supabase';
import { Account, Transaction, Category, Goal, CreditCard, AppState } from '@shared/types';
import { DEFAULT_CATEGORIES, MOCK_USER } from '@shared/config/constants';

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
    goalId: t.goal_id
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

export const databaseService = {
  async fetchAllData(): Promise<Partial<AppState> | null> {
    try {
        const { data: { user } } = await supabase.auth.getUser();
        // Fallback for demo: use a default ID if no auth user, or MOCK_USER id
        const userId = user?.id || MOCK_USER.id; 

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
            categories: (cats.data || []).length > 0 ? (cats.data || []).map(mapCategoryFromDB) : DEFAULT_CATEGORIES,
            goals: (goals.data || []).map(mapGoalFromDB)
        };
    } catch (error) {
        console.error("Critical DB Fetch Error:", error);
        return null;
    }
  },
  
  async createTransaction(t: Transaction) {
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
          user_id: t.userId,
          is_recurring: t.isRecurring,
          frequency: t.frequency,
          installment_current: t.installmentCurrent,
          installment_total: t.installmentTotal,
          goal_id: t.goalId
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
          credit_card_id: t.creditCardId
      }).eq('id', t.id);
      if (error) console.error("DB Update Transaction Error", error);
  },

  async createAccount(a: Account) {
      // We need user_id, assuming current mock user if not present
      const userId = MOCK_USER.id; 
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
      const userId = MOCK_USER.id;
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
      const userId = MOCK_USER.id;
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
        current_amount: g.currentAmount
      }).eq('id', g.id);
      if (error) console.error("DB Update Goal Error", error);
  },
  
  async createCategory(c: Category) {
      const userId = MOCK_USER.id;
      const { error } = await supabase.from('categories').insert({
          id: c.id,
          name: c.name,
          icon: c.icon,
          type: c.type,
          color: c.color,
          user_id: userId,
          is_default: false
      });
      if (error) console.error("DB Create Category Error", error);
  }
};
