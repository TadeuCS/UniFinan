
import React from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '@shared/ui';

export const QuickActions: React.FC = () => {
    const actions = [
        { to: '/new-transaction?type=EXPENSE', label: 'Despesa', icon: 'remove', color: 'bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-400' },
        { to: '/new-transaction?type=INCOME', label: 'Receita', icon: 'add', color: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400' },
        { to: '/new-transaction?scan=true', label: 'Scan', icon: 'qr_code_scanner', color: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400' },
        { to: '/import-invoice', label: 'Fatura PDF', icon: 'upload_file', color: 'bg-slate-50 text-slate-800 dark:bg-slate-800 dark:text-slate-200' },
    ];

    return (
        <div className="grid grid-cols-4 gap-3 my-2">
            {actions.map((action, idx) => (
                <Link key={idx} to={action.to} className="flex flex-col items-center gap-2 group">
                    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-sm border border-transparent hover:border-slate-200 dark:hover:border-slate-600 transition-all active:scale-90 ${action.color}`}>
                        <Icon name={action.icon} size={26} />
                    </div>
                    <span className="text-[10px] font-bold text-slate-800 dark:text-slate-200 group-hover:text-slate-800 dark:group-hover:text-white transition-colors">
                        {action.label}
                    </span>
                </Link>
            ))}
        </div>
    );
};
