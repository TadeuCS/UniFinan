import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '@app/providers/AppProvider';
import { Icon, IconButton, EmptyState } from '@shared/ui';
import { toLocalISODate, parseLocalDate, dayOf } from '@shared/lib/date';
import type { Notification } from '@shared/types';

type Filter = 'ALL' | 'UNREAD';

const TONES: Record<Notification['type'], { icon: string; box: string }> = {
    ALERT: { icon: 'warning', box: 'bg-warning-100 text-warning-800 dark:bg-warning-500/15 dark:text-warning-300' },
    TIPS: { icon: 'insights', box: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300' },
    SYSTEM: { icon: 'notifications', box: 'bg-accent-100 text-accent-800 dark:bg-accent-500/15 dark:text-accent-300' },
};

const dayLabel = (iso: string): string => {
    const day = dayOf(iso);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);
    if (day === toLocalISODate(today)) return 'Hoje';
    if (day === toLocalISODate(yesterday)) return 'Ontem';
    const text = parseLocalDate(day).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
    return text.charAt(0).toUpperCase() + text.slice(1);
};

const timeLabel = (iso: string): string => {
    const d = new Date(iso);
    // Datas salvas so com o dia (sem hora) nao mostram horario.
    if (Number.isNaN(d.getTime()) || !iso.includes('T') || /T(00|12):00:00(\.000)?(Z|[+-]00:00)?$/.test(iso)) return '';
    return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
};

export const NotificationsView: React.FC = () => {
    const { notifications, markNotificationAsRead } = useApp();
    const navigate = useNavigate();
    const [filter, setFilter] = useState<Filter>('ALL');

    const unreadCount = notifications.filter(n => !n.read).length;

    const groups = useMemo(() => {
        const sorted = notifications
            .filter(n => filter === 'ALL' || !n.read)
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        const map = new Map<string, Notification[]>();
        sorted.forEach(n => {
            const label = dayLabel(n.date);
            map.set(label, [...(map.get(label) || []), n]);
        });
        return Array.from(map.entries());
    }, [notifications, filter]);

    const markAllAsRead = () => notifications.filter(n => !n.read).forEach(n => markNotificationAsRead(n.id));

    const chip = (active: boolean) =>
        `min-h-11 px-4 rounded-full text-sm font-medium border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${active
            ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100'
            : 'bg-white text-slate-700 border-slate-300 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700'}`;

    return (
        <div className="pb-20 space-y-4 animate-fade-in">
            <div className="flex items-center gap-2">
                <IconButton icon="arrow_back" label="Voltar" onClick={() => navigate('/')} variant="ghost" className="-ml-2" />
                <h1 className="text-2xl font-bold">Notificações</h1>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
                <div role="group" aria-label="Filtro" className="flex gap-2">
                    <button type="button" aria-pressed={filter === 'ALL'} onClick={() => setFilter('ALL')} className={chip(filter === 'ALL')}>Todas</button>
                    <button type="button" aria-pressed={filter === 'UNREAD'} onClick={() => setFilter('UNREAD')} className={chip(filter === 'UNREAD')}>Não lidas ({unreadCount})</button>
                </div>
                <button
                    type="button"
                    onClick={markAllAsRead}
                    disabled={unreadCount === 0}
                    className="min-h-11 px-2 text-sm font-semibold text-primary-700 dark:text-primary-400 hover:underline disabled:opacity-50 disabled:no-underline disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 rounded-lg"
                >
                    Marcar todas como lidas
                </button>
            </div>

            {groups.length > 0 ? groups.map(([label, items]) => (
                <section key={label} aria-label={label} className="space-y-2">
                    <h2 className="px-1 text-sm font-semibold text-slate-600 dark:text-slate-400">{label}</h2>
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-card overflow-hidden">
                        {items.map(n => {
                            const tone = TONES[n.type] ?? TONES.SYSTEM;
                            const time = timeLabel(n.date);
                            return (
                                <article key={n.id} className={`flex gap-3 px-4 py-3.5 border-b last:border-b-0 border-slate-100 dark:border-slate-800 ${n.read ? '' : 'bg-slate-50 dark:bg-slate-800/50'}`}>
                                    <div aria-hidden="true" className={`size-10 rounded-xl flex items-center justify-center shrink-0 ${tone.box}`}>
                                        <Icon name={tone.icon} size={22} />
                                    </div>
                                    <div className="flex-1 min-w-0 flex flex-col gap-1">
                                        <div className="flex justify-between gap-2">
                                            <h3 className="text-sm font-semibold">{n.title}</h3>
                                            {time && <span className="text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">{time}</span>}
                                        </div>
                                        <p className="text-sm text-slate-700 dark:text-slate-300 leading-snug">{n.message}</p>
                                        {!n.read && (
                                            <button type="button" onClick={() => markNotificationAsRead(n.id)} className="self-start min-h-11 -ml-1 px-1 text-sm font-semibold text-primary-700 dark:text-primary-400 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 rounded-lg">
                                                Marcar como lida
                                            </button>
                                        )}
                                    </div>
                                    {!n.read && <span role="img" aria-label="Não lida" className="size-2.5 rounded-full bg-accent-600 shrink-0 mt-1.5" />}
                                </article>
                            );
                        })}
                    </div>
                </section>
            )) : (
                <EmptyState
                    icon={filter === 'UNREAD' ? 'mark_email_read' : 'notifications_off'}
                    title={filter === 'UNREAD' ? 'Tudo em dia' : 'Nenhuma notificação'}
                    description={filter === 'UNREAD' ? 'Nenhuma notificação não lida.' : 'Avisos de faturas, orçamentos e metas aparecem aqui.'}
                />
            )}
        </div>
    );
};
