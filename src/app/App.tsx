import React from 'react';
import { lazyWithRetry } from './lazyWithRetry';
import { HashRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AppProvider, useApp } from '@app/providers/AppProvider';
import { PrivateLayout } from '@app/layouts/BaseLayout';
import { AuthLayout } from '@app/layouts/AuthLayout';

// Pages (carregadas por rota; export nomeado -> default para React.lazy)
const Dashboard = lazyWithRetry(() => import('@pages/dashboard/ui/Dashboard').then(m => ({ default: m.Dashboard })));
const TransactionForm = lazyWithRetry(() => import('@pages/transactions/ui/TransactionForm').then(m => ({ default: m.TransactionForm })));
const TransactionsList = lazyWithRetry(() => import('@pages/transactions/ui/TransactionsList').then(m => ({ default: m.TransactionsList })));
const InvoiceImport = lazyWithRetry(() => import('@pages/transactions/ui/InvoiceImport').then(m => ({ default: m.InvoiceImport })));
const Gamification = lazyWithRetry(() => import('@pages/gamification/ui/Gamification').then(m => ({ default: m.Gamification })));
const Goals = lazyWithRetry(() => import('@pages/goals/ui/Goals').then(m => ({ default: m.Goals })));
const AccountForm = lazyWithRetry(() => import('@pages/accounts/ui/AccountForm').then(m => ({ default: m.AccountForm })));
const CreditCardForm = lazyWithRetry(() => import('@pages/credit-cards/ui/CreditCardForm').then(m => ({ default: m.CreditCardForm })));
const Login = lazyWithRetry(() => import('@pages/auth/ui/Login').then(m => ({ default: m.Login })));
const NotificationsView = lazyWithRetry(() => import('@pages/dashboard/ui/NotificationsView').then(m => ({ default: m.NotificationsView })));
const NotFound = lazyWithRetry(() => import('@pages/not-found/ui/NotFound').then(m => ({ default: m.NotFound })));
const MembersView = lazyWithRetry(() => import('@pages/settings/ui/ManagementViews').then(m => ({ default: m.MembersView })));
const AccountsListView = lazyWithRetry(() => import('@pages/settings/ui/ManagementViews').then(m => ({ default: m.AccountsListView })));
const CardsListView = lazyWithRetry(() => import('@pages/settings/ui/ManagementViews').then(m => ({ default: m.CardsListView })));
const CategoriesView = lazyWithRetry(() => import('@pages/settings/ui/ManagementViews').then(m => ({ default: m.CategoriesView })));
const BudgetsView = lazyWithRetry(() => import('@pages/settings/ui/ManagementViews').then(m => ({ default: m.BudgetsView })));
const ReportsView = lazyWithRetry(() => import('@pages/settings/ui/ManagementViews').then(m => ({ default: m.ReportsView })));
const SettingsView = lazyWithRetry(() => import('@pages/settings/ui/ManagementViews').then(m => ({ default: m.SettingsView })));

const AuthLoadingScreen: React.FC = () => (
  <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950" role="status" aria-label="Carregando">
    <div className="size-8 rounded-full border-4 border-slate-200 border-t-primary-500 animate-spin" />
  </div>
);

// Enquanto a sessao carrega, nao redireciona (evita perder o deep link); ao deslogado guarda a rota de origem.
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAuthLoading } = useApp();
  const location = useLocation();

  if (isAuthLoading) return <AuthLoadingScreen />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;

  return <>{children}</>;
};

const PublicRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { user, isAuthLoading } = useApp();
    const location = useLocation();
    if (isAuthLoading) return <AuthLoadingScreen />;
    if (user) {
      const from = (location.state as { from?: { pathname?: string; search?: string } } | null)?.from;
      return <Navigate to={from?.pathname ? `${from.pathname}${from.search || ''}` : '/'} replace />;
    }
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
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
      </HashRouter>
    </AppProvider>
  );
};

export default App;
