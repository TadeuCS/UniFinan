import React from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '@shared/ui';
import { useApp } from '@app/providers/AppProvider';

export const QuickActions: React.FC = () => {
    const { user } = useApp();
    if (!(user?.permissions?.canManageTransactions ?? true)) return null;

    const actions = [
        { to: '/new-transaction?type=EXPENSE', label: 'Despesa', icon: 'remove_circle', color: 'text-danger-700 dark:text-danger-400' },
        { to: '/new-transaction?type=INCOME', label: 'Receita', icon: 'add_circle', color: 'text-primary-700 dark:text-primary-400' },
        { to: '/new-transaction?scan=true', label: 'Escanear', icon: 'qr_code_scanner', color: 'text-accent-600 dark:text-accent-400' },
        { to: '/import-invoice', label: 'Fatura', icon: 'upload_file', color: 'text-accent-600 dark:text-accent-400' },
    ];

    return (
        <nav aria-label="Ações rápidas" className="grid grid-cols-4 gap-2">
            {actions.map(action => (
                <Link key={action.to} to={action.to} className="min-h-11 flex flex-col items-center gap-1.5 px-1 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
                    <Icon name={action.icon} size={24} className={action.color} />
                    <span className="text-xs font-medium">{action.label}</span>
                </Link>
            ))}
        </nav>
    );
};
