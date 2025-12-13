

import React from 'react';
import { NavLink } from 'react-router-dom';
import { useApp } from '@app/providers/AppProvider';
import { Icon } from './Icon';
import { Button } from './Button';
import { useTranslation } from 'react-i18next';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

// Internal Component for the actual menu content
export const SidebarContent: React.FC<{ onClose?: () => void, variant?: 'mobile' | 'desktop' }> = ({ onClose, variant = 'mobile' }) => {
    const { user, logout, shareApp } = useApp();
    const { t } = useTranslation();

    const handleShare = async () => {
        const url = shareApp();
        const shareData = {
          title: 'UniFinan',
          text: 'Organize as finanças da sua família com este app incrível!',
          url: url,
        };
    
        try {
          if (navigator.share) {
            await navigator.share(shareData);
          } else {
            await navigator.clipboard.writeText(url);
            alert('Link copiado para a área de transferência!');
          }
        } catch (err) {
          console.error('Error sharing:', err);
        }
        if (onClose) onClose();
    };

    const MenuItem: React.FC<{ to: string; icon: string; label: string; comingSoon?: boolean }> = ({ to, icon, label, comingSoon }) => (
        <NavLink 
            to={to} 
            onClick={onClose}
            className={({ isActive }) => `
                flex items-center gap-3 p-3 rounded-xl transition-all mb-1
                ${isActive 
                    ? 'bg-emerald-50 text-emerald-700 font-bold dark:bg-emerald-500/20 dark:text-emerald-400' 
                    : 'text-slate-800 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800'
                }
            `}
        >
            <Icon name={icon} size={20} className={comingSoon ? 'opacity-50' : ''} />
            <span className="flex-1 text-sm">{label}</span>
            {comingSoon && <span className="text-[10px] bg-slate-100 dark:bg-slate-700 text-slate-400 px-1.5 rounded font-medium">Em breve</span>}
        </NavLink>
    );
    
    const ActionItem: React.FC<{ icon: string; label: string; onClick: () => void; colorClass?: string }> = ({ icon, label, onClick, colorClass = "text-slate-800 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800" }) => (
        <button 
            onClick={onClick}
            className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all mb-1 text-left ${colorClass}`}
        >
            <Icon name={icon} size={20} />
            <span className="flex-1 text-sm">{label}</span>
        </button>
    );

    return (
        <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-r border-slate-100 dark:border-slate-800">
            {/* Header Profile */}
            <div className={`p-6 pt-12 pb-8 text-white relative overflow-hidden flex flex-col justify-end min-h-[160px] ${variant === 'desktop' ? 'bg-slate-900 dark:bg-slate-950' : 'bg-emerald-600'}`}>
                 {/* Decor */}
                 <div className="absolute top-[-40px] right-[-40px] w-40 h-40 bg-white/10 rounded-full z-0 pointer-events-none"></div>
                 
                 {user && (
                     <div className="relative z-10 flex flex-col gap-3">
                         <div className="bg-white/20 w-fit p-1 rounded-full backdrop-blur-sm">
                            <img src={user.avatar} alt={user.name} className="w-16 h-16 rounded-full border-2 border-white shadow-md" />
                         </div>
                         <div className="overflow-hidden">
                             <p className="font-bold text-xl truncate leading-tight">{user.name}</p>
                             <p className="text-xs opacity-80 truncate">{user.email}</p>
                         </div>
                     </div>
                 )}
            </div>
    
            <div className="flex-1 p-4 space-y-6 overflow-y-auto no-scrollbar">
                
                {/* SECTION 1: MAIN */}
                <div>
                    <p className="px-3 text-xs font-bold text-slate-400 uppercase mb-2 tracking-wider">{t('sidebar.main')}</p>
                    <MenuItem to="/" icon="dashboard" label={t('sidebar.dashboard')} />
                    <MenuItem to="/transactions" icon="receipt_long" label={t('sidebar.extract')} />
                </div>
    
                {/* SECTION 2: MANAGEMENT */}
                <div>
                    <p className="px-3 text-xs font-bold text-slate-400 uppercase mb-2 tracking-wider">{t('sidebar.management')}</p>
                    <MenuItem to="/members" icon="group" label={t('sidebar.members')} />
                    <MenuItem to="/accounts" icon="account_balance" label={t('sidebar.accounts')} />
                    <MenuItem to="/cards" icon="credit_card" label={t('sidebar.cards')} />
                    <MenuItem to="/categories" icon="category" label={t('sidebar.categories')} />
                    <MenuItem to="/goals" icon="flag" label={t('sidebar.goals')} />
                    <MenuItem to="/budgets" icon="account_balance_wallet" label={t('sidebar.budgets')} />
                </div>
    
                {/* SECTION 3: ANALYSIS */}
                <div>
                    <p className="px-3 text-xs font-bold text-slate-400 uppercase mb-2 tracking-wider">{t('sidebar.analysis')}</p>
                    <MenuItem to="/reports" icon="bar_chart" label={t('sidebar.reports')} />
                    <MenuItem to="/gamification" icon="trophy" label={t('sidebar.gamification')} />
                </div>
    
                {/* SECTION 4: SYSTEM */}
                <div>
                    <p className="px-3 text-xs font-bold text-slate-400 uppercase mb-2 tracking-wider">{t('sidebar.system')}</p>
                    <MenuItem to="/settings" icon="settings" label={t('sidebar.settings')} />
                    <ActionItem icon="share" label={t('sidebar.invite')} onClick={handleShare} colorClass="text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-900/30 font-medium" />
                </div>
            </div>
    
            {/* Footer Logout */}
            <div className="p-4 border-t border-slate-100 dark:border-slate-800">
                 <Button variant="ghost" fullWidth onClick={logout} className="text-red-500 hover:bg-red-50 hover:text-red-600 dark:text-red-400 dark:hover:bg-red-900/20 justify-start px-3">
                      <Icon name="logout" size={20} />
                      {t('sidebar.logout')}
                 </Button>
            </div>
        </div>
    );
};

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-slate-900/60 z-40 transition-opacity backdrop-blur-sm md:hidden"
        onClick={onClose}
      />

      {/* Drawer (Mobile Only Animation) */}
      <div className="fixed inset-y-0 left-0 w-[85%] max-w-xs z-50 shadow-2xl flex flex-col animate-slide-in-left md:hidden bg-white dark:bg-slate-900">
         <SidebarContent onClose={onClose} variant="mobile" />
      </div>
    </>
  );
};
