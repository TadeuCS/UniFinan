import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, Link } from 'react-router-dom';
import { useApp } from '@app/providers/AppProvider';
import { Icon, Sidebar, SidebarContent, ThemeToggle, Avatar } from '@shared/ui';

const PAGE_TITLES: Record<string, string> = {
  '/': 'Início',
  '/transactions': 'Extrato',
  '/goals': 'Metas',
  '/gamification': 'Conquistas',
};

export const PrivateLayout: React.FC = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const location = useLocation();
  const { settings, toggleBalanceVisibility, notifications, user } = useApp();

  const unreadCount = notifications.filter(n => !n.read).length;
  const canTransact = user?.permissions?.canManageTransactions ?? true;

  const mainTabsRoutes = ['/', '/transactions', '/goals', '/gamification'];

  const showHeader = mainTabsRoutes.includes(location.pathname);
  const showBottomNav = !isSidebarOpen && mainTabsRoutes.includes(location.pathname);
  const pageTitle = PAGE_TITLES[location.pathname] ?? 'UniFinan';

  // Fecha o menu ao navegar e com a tecla Esc.
  useEffect(() => { setIsSidebarOpen(false); }, [location.pathname]);
  useEffect(() => {
    if (!isSidebarOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setIsSidebarOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isSidebarOpen]);

  const navItems = [
    { to: '/', icon: 'home', label: 'Início' },
    { to: '/transactions', icon: 'receipt_long', label: 'Extrato' },
    { to: '/new-transaction', icon: 'add', label: 'Nova transação', isFab: true, hidden: !canTransact },
    { to: '/goals', icon: 'flag', label: 'Metas' },
    { to: '/gamification', icon: 'emoji_events', label: 'Conquistas' },
  ].filter(item => !item.hidden);

  const eyeLabel = settings.isBalanceHidden ? 'Mostrar valores' : 'Ocultar valores';
  const bellLabel = unreadCount > 0 ? `Notificações, ${unreadCount} não lida${unreadCount > 1 ? 's' : ''}` : 'Notificações';
  const iconBtn = 'relative size-11 flex items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500';

  return (
    <div className="flex h-screen bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-300 overflow-hidden">

      {/* Menu lateral fixo (md+) */}
      <aside className="hidden md:flex w-72 flex-col h-full border-r border-slate-200 dark:border-slate-800 z-20">
         <div className="flex-1 overflow-hidden">
            <SidebarContent variant="desktop" />
         </div>
      </aside>

      {/* Menu lateral em gaveta (mobile) */}
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

      <div className="flex-1 flex flex-col h-full relative overflow-hidden">

          {showHeader && (
            <header className="bg-slate-100/90 dark:bg-slate-950/90 backdrop-blur-md px-4 py-3 sticky top-0 z-30 flex items-center justify-between md:px-8 md:py-4 md:bg-slate-100 md:dark:bg-slate-950">
               <div className="flex items-center gap-3 min-w-0">
                  <button
                    onClick={() => setIsSidebarOpen(true)}
                    className="md:hidden rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                    aria-label="Abrir menu"
                  >
                    <Avatar src={user?.avatar} initial={user?.name} alt="" size="md" color="bg-accent-700" />
                  </button>
                  <div className="flex flex-col min-w-0 md:hidden">
                     <span className="text-xs text-slate-600 dark:text-slate-400">Olá,</span>
                     <span className="text-base font-semibold truncate">{user?.name}</span>
                  </div>
                  <h1 className="sr-only md:not-sr-only text-2xl font-bold tracking-tight">{pageTitle}</h1>
               </div>
               <div className="flex items-center gap-1 md:gap-2">
                  <button onClick={toggleBalanceVisibility} className={iconBtn} aria-label={eyeLabel} aria-pressed={settings.isBalanceHidden}>
                     <Icon name={settings.isBalanceHidden ? 'visibility_off' : 'visibility'} size={24} />
                  </button>
                  <Link to="/notifications" className={iconBtn} aria-label={bellLabel}>
                      <Icon name="notifications" size={24} />
                      {unreadCount > 0 && (
                        <span aria-hidden="true" className="absolute top-1.5 right-1.5 min-w-4 h-4 px-1 rounded-full bg-danger-600 text-white text-xs font-bold leading-4 text-center border-2 border-slate-100 dark:border-slate-950 box-content">{unreadCount > 9 ? '9+' : unreadCount}</span>
                      )}
                  </Link>
                  <ThemeToggle />
                  {canTransact && (
                    <Link to="/new-transaction" className="hidden md:inline-flex items-center gap-1.5 ml-2 min-h-11 px-4 rounded-xl bg-primary-700 hover:bg-primary-800 text-white text-[15px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2">
                      <Icon name="add" size={20} />
                      Nova transação
                    </Link>
                  )}
               </div>
            </header>
          )}

          <main className={`flex-1 overflow-y-auto no-scrollbar px-4 pb-4 md:px-8 animate-fade-in ${!showHeader ? 'pt-6' : 'pt-2'} ${showBottomNav ? 'pb-28 md:pb-4' : ''}`}>
            <div className="md:w-full md:max-w-7xl md:mx-auto max-w-md mx-auto w-full">
                <Outlet />
            </div>
          </main>

          {showBottomNav && (
            <nav aria-label="Navegação principal" className="md:hidden fixed bottom-0 left-0 right-0 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 pb-safe pt-2 z-40 h-[84px]">
                <div className="max-w-md mx-auto grid h-full items-start" style={{ gridTemplateColumns: `repeat(${navItems.length}, minmax(0, 1fr))` }}>
                {navItems.map((item) => {
                    if (item.isFab) {
                        return (
                            <div key={item.to} className="flex justify-center">
                                <NavLink
                                    to={item.to}
                                    aria-label={item.label}
                                    className="size-13 rounded-xl bg-primary-700 hover:bg-primary-800 text-white flex items-center justify-center shadow-md transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
                                >
                                    <Icon name="add" size={28} />
                                </NavLink>
                            </div>
                        );
                    }

                    return (
                        <NavLink
                            key={item.to}
                            to={item.to}
                            end={item.to === '/'}
                            className={({ isActive }) => `min-h-11 flex flex-col items-center justify-start gap-0.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${isActive ? 'text-primary-700 dark:text-primary-400' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'}`}
                        >
                            {({ isActive }) => (
                            <>
                                <Icon name={item.icon} filled={isActive} size={26} />
                                <span className={`text-xs ${isActive ? 'font-semibold' : 'font-medium'}`}>{item.label}</span>
                            </>
                            )}
                        </NavLink>
                    );
                })}
                </div>
            </nav>
          )}
      </div>
    </div>
  );
};
