import { Account, Transaction, TransactionType } from '@shared/types';

/**
 * Service to handle Open Finance integrations via Belvo.
 * 
 * NOTE: In a production environment, all direct calls to Belvo API
 * MUST be performed via a secure backend to protect Secret Keys.
 * This service mimics the behavior for the frontend application to enable
 * development and demonstration of the Open Finance flows.
 */

// Mock data to simulate external bank responses
const MOCK_BELVO_ACCOUNTS = [
    {
        id: 'belvo_acc_01',
        name: 'Conta Corrente (Open Finance)',
        balance: 1450.75,
        currency: 'BRL',
        type: 'CHECKING',
        institution: 'nubank'
    },
    {
        id: 'belvo_acc_02',
        name: 'Poupança Integrada',
        balance: 5000.00,
        currency: 'BRL',
        type: 'SAVINGS',
        institution: 'itau'
    },
    {
        id: 'belvo_acc_03',
        name: 'Investimentos XP',
        balance: 12500.00,
        currency: 'BRL',
        type: 'INVESTMENT',
        institution: 'xp'
    }
];

const MOCK_BELVO_TRANSACTIONS = [
    {
        description: 'Netflix Assinatura',
        amount: 55.90,
        type: 'OUTFLOW',
        date: new Date().toISOString(),
        status: 'PROCESSED'
    },
    {
        description: 'Salário Mensal',
        amount: 3200.00,
        type: 'INFLOW',
        date: new Date().toISOString(),
        status: 'PROCESSED'
    },
    {
        description: 'Uber *Trip',
        amount: 24.50,
        type: 'OUTFLOW',
        date: new Date(Date.now() - 86400000).toISOString(), // Yesterday
        status: 'PROCESSED'
    },
    {
        description: 'Padaria Doce Pão',
        amount: 18.20,
        type: 'OUTFLOW',
        date: new Date(Date.now() - 172800000).toISOString(), // 2 days ago
        status: 'PROCESSED'
    }
];

export const belvoService = {
  /**
   * Initiates the Belvo Widget flow.
   * In a real app, this would request an access token from your backend 
   * to initialize the Belvo Widget SDK.
   */
  async initializeWidget(): Promise<string> {
      console.log('Belvo: Initializing Widget connection...');
      return new Promise((resolve) => {
          setTimeout(() => {
              // Returns a mock Link ID representing a successful connection to a bank
              const mockLinkId = `link_${crypto.randomUUID()}`;
              console.log('Belvo: Connection successful. Link ID:', mockLinkId);
              resolve(mockLinkId);
          }, 2000); // Simulate network delay
      });
  },

  /**
   * Fetches accounts associated with a specific Link ID.
   * Maps Belvo data structure to App Account structure.
   */
  async getAccounts(linkId: string): Promise<Partial<Account>[]> {
      console.log(`Belvo: Fetching accounts for link ${linkId}...`);
      
      // Simulate API delay
      return new Promise((resolve) => {
          setTimeout(() => {
              const mappedAccounts: Partial<Account>[] = MOCK_BELVO_ACCOUNTS.map(acc => ({
                  name: acc.name,
                  balance: acc.balance,
                  type: acc.type as any,
                  bankProvider: acc.institution,
                  openFinanceStatus: 'ACTIVE',
                  lastSyncAt: new Date().toISOString()
              }));
              resolve(mappedAccounts);
          }, 1500);
      });
  },

  /**
   * Fetches transactions for a specific link and date range.
   * Maps Belvo transaction types (INFLOW/OUTFLOW) to App types (INCOME/EXPENSE).
   */
  async getTransactions(linkId: string, dateFrom: string): Promise<Partial<Transaction>[]> {
      console.log(`Belvo: Fetching transactions for link ${linkId} from ${dateFrom}...`);

      return new Promise((resolve) => {
          setTimeout(() => {
              // Map Belvo transaction format to App format
              const mappedTransactions: Partial<Transaction>[] = MOCK_BELVO_TRANSACTIONS.map(t => ({
                  description: t.description,
                  amount: t.amount,
                  date: t.date,
                  type: (t.type === 'INFLOW' ? 'INCOME' : 'EXPENSE') as TransactionType,
                  status: 'COMPLETED'
              }));
              resolve(mappedTransactions);
          }, 1500);
      });
  },

  /**
   * Refreshes data for an existing link.
   * Used when user manually requests a sync.
   */
  async syncLink(linkId: string): Promise<boolean> {
      console.log(`Belvo: Syncing link ${linkId}...`);
      // In a real scenario, this triggers a webhook when data is ready.
      // Here we just acknowledge the command.
      return new Promise(resolve => setTimeout(() => resolve(true), 1000));
  },

  /**
   * Deletes a link (revokes access).
   */
  async deleteLink(linkId: string): Promise<void> {
      console.log(`Belvo: Deleting link ${linkId}...`);
      return new Promise(resolve => setTimeout(resolve, 500));
  }
};