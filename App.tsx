import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { PrivateLayout } from './components/Layout';
import { AuthLayout } from './components/layouts/AuthLayout';
import { Dashboard } from './components/views/Dashboard';
import { TransactionForm } from './components/views/TransactionForm';
import { Gamification } from './components/views/Gamification';
import { Goals } from './components/views/Goals';
import { AccountForm } from './components/views/AccountForm';
import { CreditCardForm } from './components/views/CreditCardForm';
import { Login } from './components/views/Login';
import { TransactionsList } from './components/views/TransactionsList';
import { 
  MembersView, 
  AccountsListView, 
  CardsListView, 
  CategoriesView, 
  BudgetsView, 
  ReportsView, 
  SettingsView 
} from './components/views/ManagementViews';

// Guard for routes that require authentication
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useApp();
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
};

// Guard for routes that are ONLY for non-authenticated users (Login)
const PublicRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { user } = useApp();
    if (user) {
      return <Navigate to="/" replace />;
    }
    return <>{children}</>;
};

const App: React.FC = () => {
  return (
    <AppProvider>
      <HashRouter>
          <Routes>
            {/* Public Routes (Auth) */}
            <Route element={<AuthLayout />}>
                <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
            </Route>

            {/* Protected Routes (App) */}
            <Route element={<ProtectedRoute><PrivateLayout /></ProtectedRoute>}>
                <Route path="/" element={<Dashboard />} />
                
                {/* Core Features */}
                <Route path="/transactions" element={<TransactionsList />} />
                <Route path="/add" element={<TransactionForm />} />
                <Route path="/edit-transaction/:id" element={<TransactionForm />} />
                
                {/* Management Routes */}
                <Route path="/members" element={<MembersView />} />
                
                <Route path="/accounts" element={<AccountsListView />} />
                <Route path="/add-account" element={<AccountForm />} />
                <Route path="/edit-account/:id" element={<AccountForm />} />
                
                <Route path="/cards" element={<CardsListView />} />
                <Route path="/add-card" element={<CreditCardForm />} />
                <Route path="/edit-card/:id" element={<CreditCardForm />} />
                
                <Route path="/categories" element={<CategoriesView />} />
                <Route path="/goals" element={<Goals />} />
                
                <Route path="/budgets" element={<BudgetsView />} />
                <Route path="/reports" element={<ReportsView />} />
                
                <Route path="/gamification" element={<Gamification />} />
                <Route path="/settings" element={<SettingsView />} />
            </Route>

            {/* Catch all */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
      </HashRouter>
    </AppProvider>
  );
};

export default App;