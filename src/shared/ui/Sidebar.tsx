import React, { useRef, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useApp } from '@app/providers/AppProvider';
import { Icon } from './Icon';
import { Button } from './Button';
import { Modal } from './Modal';
import { Avatar } from './Avatar';
import { useDialog } from './useDialog';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

interface MenuEntry { to: string; icon: string; label: string; count?: number }

const POINTS_PER_LEVEL = 1000;

// Conteudo do menu (usado na gaveta mobile e na barra fixa desktop)
export const SidebarContent: React.FC<{ onClose?: () => void, variant?: 'mobile' | 'desktop' }> = ({ onClose, variant = 'mobile' }) => {
    const { user, logout, shareApp, gamification, notifications } = useApp();
    const [confirmLogout, setConfirmLogout] = useState(false);
    const [shareMessage, setShareMessage] = useState('');

    const unread = notifications.filter(n => !n.read).length;
    const level = gamification?.level ?? 1;
    const points = gamification?.totalPoints ?? 0;
    const levelProgress = Math.min(100, Math.round(((points % POINTS_PER_LEVEL) / POINTS_PER_LEVEL) * 100));

    const sections: { title: string; items: MenuEntry[] }[] = [
        { title: 'Principal', items: [
            { to: '/', icon: 'home', label: 'Início' },
            { to: '/transactions', icon: 'receipt_long', label: 'Extrato' },
            { to: '/notifications', icon: 'notifications', label: 'Notificações', count: unread },
        ] },
        { title: 'Gerenciar', items: [
            { to: '/accounts', icon: 'account_balance', label: 'Contas' },
            { to: '/cards', icon: 'credit_card', label: 'Cartões' },
            { to: '/categories', icon: 'category', label: 'Categorias' },
            { to: '/members', icon: 'group', label: 'Membros' },
        ] },
        { title: 'Análise', items: [
            { to: '/budgets', icon: 'pie_chart', label: 'Orçamentos' },
            { to: '/goals', icon: 'flag', label: 'Metas' },
            { to: '/reports', icon: 'bar_chart', label: 'Relatórios' },
            { to: '/gamification', icon: 'emoji_events', label: 'Conquistas' },
        ] },
        { title: 'Sistema', items: [
            { to: '/import-invoice', icon: 'upload_file', label: 'Importar fatura' },
            { to: '/settings', icon: 'settings', label: 'Configurações' },
        ] },
    ];

    const handleShare = async () => {
        const url = shareApp();
        const shareData = {
          title: 'UniFinan',
          text: 'Organize as finanças da sua família com o UniFinan.',
          url,
        };
        try {
          if (navigator.share) {
            await navigator.share(shareData);
          } else {
            await navigator.clipboard.writeText(url);
            setShareMessage('Link copiado.');
          }
        } catch (err) {
          // Cancelar o compartilhamento nativo lanca AbortError: nao e falha.
          if ((err as Error)?.name !== 'AbortError') setShareMessage('Não foi possível compartilhar.');
        }
    };

    const rowBase = 'flex items-center gap-3 min-h-11 px-3 rounded-xl text-[15px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500';

    return (
        <div className="flex flex-col h-full bg-white dark:bg-slate-900">
            {/* Perfil */}
            <div className="p-4 pt-5 border-b border-slate-200 dark:border-slate-800 flex flex-col gap-3">
                {user && (
                    <div className="flex items-center gap-3">
                        <Avatar src={user.avatar} initial={user.name} alt="" size="lg" color="bg-accent-700" />
                        <div className="flex-1 min-w-0">
                            <p className="text-base font-semibold truncate">{user.name}</p>
                            <p className="text-xs text-slate-600 dark:text-slate-400 truncate">{user.email}</p>
                        </div>
                        {variant === 'mobile' && onClose && (
                            <button onClick={onClose} aria-label="Fechar menu" className="size-11 flex items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
                                <Icon name="close" size={24} />
                            </button>
                        )}
                    </div>
                )}
                <NavLink to="/gamification" onClick={onClose} className="flex items-center gap-2.5 rounded-xl bg-accent-50 dark:bg-accent-500/15 px-3 py-2.5 text-accent-800 dark:text-accent-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
                    <Icon name="military_tech" size={22} filled />
                    <div className="flex-1 flex flex-col gap-1">
                        <span className="text-sm font-semibold tabular-nums">Nível {level} · {points.toLocaleString('pt-BR')} pontos</span>
                        <div className="h-1.5 rounded-full bg-accent-200 dark:bg-accent-500/25 overflow-hidden" role="progressbar" aria-label="Progresso para o próximo nível" aria-valuemin={0} aria-valuemax={100} aria-valuenow={levelProgress}>
                            <div className="h-full rounded-full bg-accent-600 dark:bg-accent-400" style={{ width: `${levelProgress}%` }} />
                        </div>
                    </div>
                </NavLink>
            </div>

            <nav aria-label="Menu" className="flex-1 px-2 pb-4 overflow-y-auto no-scrollbar">
                {sections.map(section => (
                    <div key={section.title} className="pt-2">
                        <h2 className="px-3 py-1 text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">{section.title}</h2>
                        {section.items.map(item => (
                            <NavLink
                                key={item.to}
                                to={item.to}
                                end={item.to === '/'}
                                onClick={onClose}
                                className={({ isActive }) => `${rowBase} ${isActive
                                    ? 'bg-primary-50 text-primary-800 font-semibold dark:bg-primary-500/15 dark:text-primary-400'
                                    : 'text-slate-900 font-medium hover:bg-slate-50 dark:text-slate-100 dark:hover:bg-slate-800'}`}
                            >
                                <Icon name={item.icon} size={22} />
                                <span className="flex-1">{item.label}</span>
                                {!!item.count && (
                                    <span className="min-w-5 h-5 px-1.5 rounded-full bg-danger-600 text-white text-xs font-bold flex items-center justify-center" aria-label={`${item.count} não lida${item.count > 1 ? 's' : ''}`}>{item.count}</span>
                                )}
                            </NavLink>
                        ))}
                    </div>
                ))}
                <div className="pt-2">
                    <button onClick={handleShare} className={`${rowBase} w-full text-left text-accent-700 font-medium hover:bg-accent-50 dark:text-accent-400 dark:hover:bg-accent-500/15`}>
                        <Icon name="share" size={22} />
                        <span className="flex-1">Convidar amigos</span>
                    </button>
                    <p role="status" className="px-3 text-xs text-slate-600 dark:text-slate-400">{shareMessage}</p>
                </div>
            </nav>

            <div className="p-2 border-t border-slate-200 dark:border-slate-800">
                <button onClick={() => setConfirmLogout(true)} className={`${rowBase} w-full min-h-12 font-semibold text-danger-700 hover:bg-danger-50 dark:text-danger-400 dark:hover:bg-danger-500/15`}>
                    <Icon name="logout" size={22} />
                    Sair da conta
                </button>
            </div>

            <Modal isOpen={confirmLogout} onClose={() => setConfirmLogout(false)} title="Sair da conta?">
                <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">Você precisará entrar novamente para acessar suas finanças.</p>
                <div className="flex gap-2">
                    <Button variant="secondary" fullWidth onClick={() => setConfirmLogout(false)}>Cancelar</Button>
                    <Button variant="danger" fullWidth onClick={() => { setConfirmLogout(false); if (onClose) onClose(); logout(); }}>Sair</Button>
                </div>
            </Modal>
        </div>
    );
};

const Drawer: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const ref = useRef<HTMLDivElement>(null);
  useDialog(ref, onClose);
  return (
    <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Menu" className="fixed inset-y-0 left-0 w-[85%] max-w-xs z-50 shadow-xl flex flex-col animate-slide-in-left md:hidden bg-white dark:bg-slate-900 focus:outline-none">
       <SidebarContent onClose={onClose} variant="mobile" />
    </div>
  );
};

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <>
      <div
        className="fixed inset-0 bg-slate-900/60 z-40 md:hidden"
        onClick={onClose}
        aria-hidden="true"
      />
      <Drawer onClose={onClose} />
    </>
  );
};
