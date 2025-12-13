
import React, { useState } from 'react';
import { NavLink, Outlet, useLocation, Link } from 'react-router-dom';
import { useApp } from '@app/providers/AppProvider';
import { Icon, Sidebar, SidebarContent, ThemeToggle } from '@shared/ui';

export const PrivateLayout: React.FC = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const location = useLocation();
  const { settings, toggleBalanceVisibility, notifications, user } = useApp();

  const unreadCount = notifications.filter(n => !n.read).length;
  const canTransact = user?.permissions?.canManageTransactions ?? true;

  const mainTabsRoutes = ['/', '/transactions', '/goals', '/gamification'];
  const appShellRoutes = ['/', '/transactions', '/goals', '/gamification'];
  
  const showHeader = appShellRoutes.includes(location.pathname);
  const showBottomNav = !isSidebarOpen && mainTabsRoutes.includes(location.pathname);

  // Filter out FAB if no permission
  const navItems = [
    { to: '/', icon: 'dashboard', label: 'Início' },
    { to: '/transactions', icon: 'receipt_long', label: 'Extrato' },
    { to: '/new-transaction', icon: 'add', label: 'Novo', isFab: true, hidden: !canTransact },
    { to: '/goals', icon: 'flag', label: 'Sonhos' },
    { to: '/gamification', icon: 'trophy', label: 'Jogar' },
  ].filter(item => !item.hidden);

  return (
    <div className="flex h-screen bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-300 overflow-hidden">
      
      {/* DESKTOP SIDEBAR (Visible on md+) */}
      <aside className="hidden md:flex w-72 flex-col h-full border-r border-slate-200 dark:border-slate-800 shadow-xl z-20">
         <div className="flex-1 overflow-hidden">
            <SidebarContent variant="desktop" />
         </div>
      </aside>

      {/* MOBILE SIDEBAR (Drawer) */}
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 flex flex-col h-full relative overflow-hidden">
          
          {/* Header */}
          {showHeader && (
            <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-md p-4 sticky top-0 z-30 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between transition-all animate-slide-down md:px-8">
               <div className="flex items-center gap-3">
                  <button onClick={() => setIsSidebarOpen(true)} className="md:hidden p-2 -ml-2 text-slate-700 dark:text-slate-200 rounded-xl active:bg-slate-100 dark:active:bg-slate-800 transition-colors focus:ring-2 focus:ring-primary-500" aria-label="Abrir menu lateral">
                     <Icon name="menu" size={26} />
                  </button>
                  <h1 className="text-lg font-bold text-slate-800 dark:text-white tracking-tight md:text-2xl">UniFinan</h1>
               </div>
               <div className="flex items-center gap-2">
                  <button onClick={toggleBalanceVisibility} className="p-2 text-slate-800 hover:text-slate-700 dark:text-slate-200 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus:ring-2 focus:ring-primary-500" aria-label={settings.isBalanceHidden ? 'Mostrar saldo' : 'Ocultar saldo'}>
                     <Icon name={settings.isBalanceHidden ? 'visibility_off' : 'visibility'} size={22} />
                  </button>
                  <Link to="/notifications" className="text-slate-800 hover:text-slate-700 dark:text-slate-200 dark:hover:text-slate-200 relative p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                      <Icon name="notifications" size={24} />
                      {unreadCount > 0 && (
                        <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full border border-white dark:border-slate-900"></span>
                      )}
                  </Link>
                  <ThemeToggle />
                  <div className="hidden md:flex items-center gap-3 ml-4 pl-4 border-l border-slate-200 dark:border-slate-700">
                      <div className="text-right">
                          <p className="text-sm font-bold text-slate-800 dark:text-white">{user?.name}</p>
                          <p className="text-xs text-slate-800 dark:text-slate-200">Nível {user?.points ? Math.floor(user.points / 1000) + 1 : 1}</p>
                      </div>
                      <img src={user?.avatar} className="w-10 h-10 rounded-full border border-slate-200 dark:border-slate-700" />
                  </div>
               </div>
            </div>
          )}

          {/* Scrollable Main Content */}
          <main className={`flex-1 overflow-y-auto no-scrollbar p-4 md:p-8 animate-fade-in ${!showHeader ? 'pt-6' : ''} ${showBottomNav ? 'pb-28' : 'pb-4'}`}>
            {/* Constrain width only on mobile, allow full width on desktop */}
            <div className="md:w-full md:max-w-7xl md:mx-auto max-w-md mx-auto w-full">
                <Outlet />
            </div>
          </main>

          {/* Mobile Bottom Navigation */}
          {showBottomNav && (
            <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border-t border-slate-200/60 dark:border-slate-800 pb-safe pt-1 z-50 h-[84px] shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.02)] animate-slide-up">
                <div className="max-w-md mx-auto grid grid-cols-5 h-full items-start pt-3">
                {navItems.map((item) => {
                    if (item.isFab) {
                        return (
                            <div key={item.to} className="relative flex justify-center -top-8 group">
                                <NavLink
                                    to={item.to}
                                    className="bg-primary-600 text-white rounded-full w-14 h-14 flex items-center justify-center shadow-lg shadow-primary-600/40 transform transition-all duration-200 active:scale-90 group-hover:scale-105 group-hover:shadow-primary-600/60"
                                >
                                    <Icon name="add" size={32} />
                                </NavLink>
                            </div>
                        );
                    }

                    return (
                        <NavLink
                            key={item.to}
                            to={item.to}
                            className={({ isActive }) => `
                            flex flex-col items-center justify-start gap-1 transition-all duration-200 group
                            ${isActive ? 'text-primary-700 dark:text-primary-400' : 'text-slate-400 hover:text-slate-800 dark:hover:text-slate-300'}
                            `}
                        >
                            {({ isActive }) => (
                            <>
                                <div className={`transition-transform duration-300 ${isActive ? '-translate-y-1' : 'group-active:scale-90'}`}>
                                    <Icon name={item.icon} filled={isActive} size={26} />
                                </div>
                                <span className={`text-[10px] transition-all ${isActive ? 'font-bold opacity-100' : 'font-medium opacity-80'}`}>
                                    {item.label}
                                </span>
                                <span className={`w-1 h-1 bg-primary-600 dark:bg-primary-400 rounded-full mt-1 transition-all duration-300 ${isActive ? 'opacity-100 scale-100' : 'opacity-0 scale-0'}`}></span>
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
