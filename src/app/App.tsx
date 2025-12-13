import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider, useApp } from '@app/providers/AppProvider';
import { PrivateLayout } from '@app/layouts/BaseLayout';
import { AuthLayout } from '@app/layouts/AuthLayout';

// Pages
import { Dashboard } from '@pages/dashboard/ui/Dashboard';
import { TransactionForm } from '@pages/transactions/ui/TransactionForm';
import { TransactionsList } from '@pages/transactions/ui/TransactionsList';
import { InvoiceImport } from '@pages/transactions/ui/InvoiceImport';
import { Gamification } from '@pages/gamification/ui/Gamification';
import { Goals } from '@pages/goals/ui/Goals';
import { AccountForm } from '@pages/accounts/ui/AccountForm';
import { CreditCardForm } from '@pages/credit-cards/ui/CreditCardForm';
import { Login } from '@pages/auth/ui/Login';
import { NotificationsView } from '@pages/dashboard/ui/NotificationsView';
import { 
  MembersView, 
  AccountsListView, 
  CardsListView, 
  CategoriesView, 
  BudgetsView, 
  ReportsView, 
  SettingsView 
} from '@pages/settings/ui/ManagementViews';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useApp();
  
  if (!user) return <Navigate to="/login" replace />;

  return <>{children}</>;
};

const PublicRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { user } = useApp();
    if (user) return <Navigate to="/" replace />;
    return <>{children}</>;
};

const App: React.FC = () => {
  return (
    <AppProvider>
      <HashRouter>
          <Routes>
            <Route element={<AuthLayout />}>
                <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
            </Route>

            <Route element={<ProtectedRoute><PrivateLayout /></ProtectedRoute>}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/transactions" element={<TransactionsList />} />
              <Route path="/new-transaction" element={<TransactionForm />} />
              <Route path="/edit-transaction/:id" element={<TransactionForm />} />
              <Route path="/import-invoice" element={<InvoiceImport />} />
              <Route path="/goals" element={<Goals />} />
              <Route path="/gamification" element={<Gamification />} />
              <Route path="/new-account" element={<AccountForm />} />
              <Route path="/edit-account/:id" element={<AccountForm />} />
              <Route path="/new-credit-card" element={<CreditCardForm />} />
              <Route path="/edit-credit-card/:id" element={<CreditCardForm />} />
              <Route path="/notifications" element={<NotificationsView />} />
              
              {/* Management Routes */}
              <Route path="/members" element={<MembersView />} />
              <Route path="/accounts" element={<AccountsListView />} />
              <Route path="/cards" element={<CardsListView />} />
              <Route path="/categories" element={<CategoriesView />} />
              <Route path="/budgets" element={<BudgetsView />} />
              <Route path="/reports" element={<ReportsView />} />
              <Route path="/settings" element={<SettingsView />} />
            </Route>
          </Routes>
      </HashRouter>
    </AppProvider>
  );
};

export default App;
