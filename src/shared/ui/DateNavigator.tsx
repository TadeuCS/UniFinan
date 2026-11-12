import React from 'react';
import { Icon } from './Icon';

export interface DateNavigatorProps {
  date: Date;
  onChange: (_date: Date) => void;
  format?: 'full' | 'short' | 'month-year';
  variant?: 'default' | 'minimal';
  className?: string;
}

export const DateNavigator: React.FC<DateNavigatorProps> = ({
  date,
  onChange,
  format = 'full',
  variant = 'default',
  className = '',
}) => {
  const navigateMonth = (direction: 'prev' | 'next') => {
    const newDate = new Date(date);
    newDate.setMonth(newDate.getMonth() + (direction === 'next' ? 1 : -1));
    onChange(newDate);
  };

  const formatDate = () => {
    const options: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: format === 'short' ? 'short' : 'long',
      ...(format === 'full' && { day: 'numeric' }),
    };
    return date.toLocaleDateString('pt-BR', options);
  };

  const isCurrentMonth = () => {
    const now = new Date();
    return (
      date.getMonth() === now.getMonth() &&
      date.getFullYear() === now.getFullYear()
    );
  };

  if (variant === 'minimal') {
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        <button
          onClick={() => navigateMonth('prev')}
          className="size-11 flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
          aria-label="Mês anterior"
        >
          <Icon name="chevron_left" size={20} />
        </button>
        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 min-w-[140px] text-center capitalize">
          {formatDate()}
        </span>
        <button
          onClick={() => navigateMonth('next')}
          className="size-11 flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
          aria-label="Próximo mês"
        >
          <Icon name="chevron_right" size={20} />
        </button>
      </div>
    );
  }

  return (
    <div
      className={`flex items-center justify-between bg-white dark:bg-slate-900 p-2 rounded-card border border-slate-200 dark:border-slate-800 ${className}`}
    >
      <button
        onClick={() => navigateMonth('prev')}
        className="size-11 flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
        aria-label="Mês anterior"
      >
        <Icon name="chevron_left" />
      </button>
      <div className="flex flex-col items-center px-4">
        <span className="text-base font-semibold text-slate-900 dark:text-slate-100 capitalize">
          {formatDate()}
        </span>
        {isCurrentMonth() && (
          <span className="text-xs text-primary-700 dark:text-primary-400 font-semibold">
            Mês atual
          </span>
        )}
      </div>
      <button
        onClick={() => navigateMonth('next')}
        className="size-11 flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
        aria-label="Próximo mês"
      >
        <Icon name="chevron_right" />
      </button>
    </div>
  );
};
