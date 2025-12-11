import React, { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { Icon } from './ui/Icon';
import { Sidebar } from './ui/Sidebar';

export const PrivateLayout: React.FC = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const location = useLocation();

  // Define which routes should show the Bottom Navigation Bar
  // These are the "Root" tabs of the application
  const showBottomNavRoutes = ['/', '/transactions', '/goals', '/gamification'];
  
  // Logic: Show bar only if Sidebar is CLOSED AND current path is in the allowed list
  const shouldShowBottomNav = !isSidebarOpen && showBottomNavRoutes.includes(location.pathname);

  const navItems = [
    { to: '/', icon: 'dashboard', label: 'Início' },
    { to: '/transactions', icon: 'receipt_long', label: 'Extrato' },
    { to: '/add', icon: 'add', label: 'Novo', isFab: true },
    { to: '/goals', icon: 'flag', label: 'Sonhos' },
    { to: '/gamification', icon: 'trophy', label: 'Jogar' },
  ];

  return (
    <div className={`min-h-screen bg-slate-50 text-slate-900 ${shouldShowBottomNav ? 'pb-28' : 'pb-4'}`}>
      {/* Sidebar */}
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

      {/* Header Mobile */}
      <div className="bg-white/80 backdrop-blur-md p-4 sticky top-0 z-30 border-b border-slate-100 flex items-center justify-between transition-all">
         <div className="flex items-center gap-3">
            <button onClick={() => setIsSidebarOpen(true)} className="p-2 -ml-2 text-slate-700 rounded-xl active:bg-slate-100 transition-colors">
               <Icon name="menu" size={26} />
            </button>
            <h1 className="text-lg font-bold text-slate-800 tracking-tight">UniFinan</h1>
         </div>
         <div className="flex items-center gap-2">
            <div className="bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wide">BETA</div>
            <button className="text-slate-500 hover:text-slate-700 transition-colors relative">
                <Icon name="notifications" size={24} />
                <span className="absolute top-0 right-0 w-2 h-2 bg-red-500 rounded-full border border-white"></span>
            </button>
         </div>
      </div>

      {/* Main Content Rendered Here via Router */}
      <main className="max-w-md mx-auto p-4 animate-fade-in">
        <Outlet />
      </main>

      {/* Bottom Navigation - Optimized Layout */}
      {shouldShowBottomNav && (
        <nav className="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-xl border-t border-slate-200/60 pb-safe pt-1 z-50 h-[84px] shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.02)] animate-slide-up">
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
                        ${isActive ? 'text-primary-700' : 'text-slate-400 hover:text-slate-500'}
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
                            {/* Active Indicator Dot */}
                            <span className={`w-1 h-1 bg-primary-600 rounded-full mt-1 transition-all duration-300 ${isActive ? 'opacity-100 scale-100' : 'opacity-0 scale-0'}`}></span>
                        </>
                        )}
                    </NavLink>
                );
            })}
            </div>
        </nav>
      )}
    </div>
  );
};