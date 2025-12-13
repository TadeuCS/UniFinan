
// This service is currently a placeholder for future Supabase integration.
// The app is currently using localStorage for persistence (Demo Mode).

export const databaseService = {
  async fetchAllData() {
    return null;
  },
  
  async createTransaction(t: any) {},
  async updateTransaction(t: any) {},
  async deleteTransaction(id: string) {},
  
  async createAccount(a: any) {},
  async updateAccount(a: any) {},
  async deleteAccount(id: string) {},
  
  async createCard(c: any) {},
  async updateCard(c: any) {},
  
  async createGoal(g: any) {},
  async updateGoal(g: any) {},
  
  async createCategory(c: any) {},
  async updateCategory(c: any) {}
};
