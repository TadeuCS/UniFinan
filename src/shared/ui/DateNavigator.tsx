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
          className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
          aria-label="Mês anterior"
        >
          <Icon name="chevron_left" size={20} />
        </button>
        <span className="text-sm font-bold text-slate-800 dark:text-white min-w-[140px] text-center">
          {formatDate()}
        </span>
        <button
          onClick={() => navigateMonth('next')}
          className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
          aria-label="Próximo mês"
        >
          <Icon name="chevron_right" size={20} />
        </button>
      </div>
    );
  }

  return (
    <div
      className={`flex items-center justify-between bg-white dark:bg-slate-800 p-2 rounded-2xl shadow-sm dark:shadow-black/20 border border-slate-100 dark:border-slate-700 ${className}`}
    >
      <button
        onClick={() => navigateMonth('prev')}
        className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 transition-colors"
        aria-label="Mês anterior"
      >
        <Icon name="chevron_left" />
      </button>
      <div className="flex flex-col items-center px-4">
        <span className="text-sm font-bold text-slate-800 dark:text-white">
          {formatDate()}
        </span>
        {isCurrentMonth() && (
          <span className="text-[10px] text-primary-600 dark:text-primary-400 font-bold">
            Mês atual
          </span>
        )}
      </div>
      <button
        onClick={() => navigateMonth('next')}
        className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 transition-colors"
        aria-label="Próximo mês"
      >
        <Icon name="chevron_right" />
      </button>
    </div>
  );
};
