import React from 'react';
import { useNavigate } from 'react-router-dom';
import { IconButton } from '@shared/ui';

/** Superficie padrao dos cards de gestao. */
export const CARD_CLASS = 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-card';

export const PageHeader: React.FC<{ title: string; action?: React.ReactNode; backToHome?: boolean }> = ({ title, action, backToHome = false }) => {
  const navigate = useNavigate();
  return (
    <div className="flex items-center justify-between gap-3 mb-6">
      <div className="flex items-center gap-2 min-w-0">
        <IconButton icon="arrow_back" variant="ghost" label="Voltar" onClick={() => (backToHome ? navigate('/') : navigate(-1))} />
        <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 truncate">{title}</h2>
      </div>
      {action}
    </div>
  );
};
