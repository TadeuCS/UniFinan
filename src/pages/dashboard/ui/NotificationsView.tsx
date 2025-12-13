import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '@app/providers/AppProvider';
import { Icon } from '@shared/ui';

export const NotificationsView: React.FC = () => {
    const { notifications, markNotificationAsRead } = useApp();
    const navigate = useNavigate();
    const [filter, setFilter] = useState<'ALL' | 'UNREAD' | 'WEEK'>('ALL');

    const filtered = notifications.filter(n => {
        if (filter === 'UNREAD') return !n.read;
        if (filter === 'WEEK') {
            const oneWeekAgo = new Date();
            oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
            return new Date(n.date) > oneWeekAgo;
        }
        return true;
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const handleClick = (id: string) => {
        markNotificationAsRead(id);
    };

    return (
        <div className="pb-20 space-y-4 animate-fade-in">
             <div className="flex items-center gap-4 mb-2">
                <button onClick={() => navigate('/')} className="p-2 -ml-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300">
                    <Icon name="arrow_back" size={24} />
                </button>
                <h2 className="text-xl font-bold text-slate-800 dark:text-white">Notificações</h2>
            </div>

            <div className="flex gap-2 pb-2 overflow-x-auto">
                <button onClick={() => setFilter('ALL')} className={`px-4 py-1.5 rounded-full text-xs font-bold ${filter === 'ALL' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600'}`}>Todas</button>
                <button onClick={() => setFilter('UNREAD')} className={`px-4 py-1.5 rounded-full text-xs font-bold ${filter === 'UNREAD' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600'}`}>Não lidas</button>
                <button onClick={() => setFilter('WEEK')} className={`px-4 py-1.5 rounded-full text-xs font-bold ${filter === 'WEEK' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600'}`}>Últimos 7 dias</button>
            </div>

            <div className="space-y-2">
                {filtered.length > 0 ? filtered.map(n => (
                    <div key={n.id} onClick={() => handleClick(n.id)} className={`p-4 rounded-2xl flex gap-4 transition-all ${n.read ? 'bg-white dark:bg-slate-800 opacity-80' : 'bg-white dark:bg-slate-800 border-l-4 border-primary-500 shadow-sm'}`}>
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${n.type === 'ALERT' ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'}`}>
                            <Icon name={n.type === 'ALERT' ? 'warning' : 'tips_and_updates'} />
                        </div>
                        <div>
                            <h4 className={`text-sm font-bold ${n.read ? 'text-slate-600 dark:text-slate-400' : 'text-slate-800 dark:text-white'}`}>{n.title}</h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{n.message}</p>
                            <span className="text-[10px] text-slate-400 mt-2 block">{new Date(n.date).toLocaleDateString()}</span>
                        </div>
                    </div>
                )) : (
                    <div className="text-center py-10 text-slate-400">
                        <Icon name="notifications_off" size={48} className="mx-auto mb-2 opacity-50" />
                        <p>Nenhuma notificação encontrada.</p>
                    </div>
                )}
            </div>
        </div>
    );
};