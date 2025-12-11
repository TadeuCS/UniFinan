import { supabase } from '../lib/supabase';
import { Transaction, Account, Category, Goal, CreditCard, User } from '../types';

// Helper to standardise error handling
const handleSupabaseError = (error: any, context: string) => {
  if (error) {
    console.error(`Error in ${context}:`, error);
    throw error;
  }
};

export const databaseService = {
  // --- AUTH & PROFILE ---
  
  async getProfile(userId: string) {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();
    
    if (error && error.code !== 'PGRST116') handleSupabaseError(error, 'getProfile');
    return data;
  },

  async updateProfile(user: User) {
    const { error } = await supabase
      .from('profiles')
      .upsert({
        id: user.id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        points: user.points,
        updated_at: new Date()
      });
    handleSupabaseError(error, 'updateProfile');
  },

  // --- SYNC DATA (READ) ---
  
  async fetchAllData(userId: string) {
    // In a real scenario, you might want to implement RLS (Row Level Security) 
    // so you don't need to manually filter by userId in the query if the table is shared properly.
    // For now, assuming a 'family_id' or shared access logic exists or we just fetch user's data.
    
    const [transactions, accounts, categories, goals, cards] = await Promise.all([
      supabase.from('transactions').select('*').order('date', { ascending: false }),
      supabase.from('accounts').select('*'),
      supabase.from('categories').select('*'),
      supabase.from('goals').select('*'),
      supabase.from('credit_cards').select('*')
    ]);

    return {
      transactions: transactions.data || [],
      accounts: accounts.data || [],
      categories: categories.data || [],
      goals: goals.data || [],
      creditCards: cards.data || []
    };
  },

  // --- TRANSACTIONS (CRUD) ---

  async createTransaction(transaction: Transaction) {
    // Clean up object to match DB columns (converting camelCase to snake_case if needed)
    // Assuming DB columns match TS interface for simplicity in this example
    const { error } = await supabase
      .from('transactions')
      .insert(transaction);
    
    handleSupabaseError(error, 'createTransaction');
  },

  async updateTransaction(transaction: Transaction) {
    const { error } = await supabase
      .from('transactions')
      .update(transaction)
      .eq('id', transaction.id);
      
    handleSupabaseError(error, 'updateTransaction');
  },

  async deleteTransaction(transactionId: string) {
    const { error } = await supabase
      .from('transactions')
      .delete()
      .eq('id', transactionId);
      
    handleSupabaseError(error, 'deleteTransaction');
  },

  // --- ACCOUNTS ---

  async createAccount(account: Account) {
    const { error } = await supabase.from('accounts').insert(account);
    handleSupabaseError(error, 'createAccount');
  },

  async updateAccount(account: Account) {
    const { error } = await supabase.from('accounts').update(account).eq('id', account.id);
    handleSupabaseError(error, 'updateAccount');
  },

  // --- REALTIME SUBSCRIPTIONS ---
  
  // This function sets up listeners for any changes in the DB
  // enabling the "Partner updates, I see it instantly" feature.
  subscribeToChanges(callback: (payload: any) => void) {
    const subscription = supabase
      .channel('schema-db-changes')
      .on(
        'postgres_changes',
        {
          event: '*', // Listen to INSERT, UPDATE, DELETE
          schema: 'public',
        },
        (payload) => {
          console.log('Realtime change received!', payload);
          callback(payload);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(subscription);
    };
  }
};
