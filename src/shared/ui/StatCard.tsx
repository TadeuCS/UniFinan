import React from 'react';
import { Icon } from './Icon';

export interface StatCardProps extends React.HTMLAttributes<HTMLDivElement> {
  label: string;
  value: string | number;
  icon?: string;
  trend?: string;
  variant?: 'default' | 'success' | 'danger' | 'warning' | 'info' | 'primary';
  size?: 'sm' | 'md' | 'lg';
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  icon,
  trend,
  variant = 'default',
  size = 'md',
  className = '',
  ...props
}) => {
  const variants = {
    default: {
      bg: 'bg-slate-50 dark:bg-slate-800',
      text: 'text-slate-800 dark:text-white',
      label: 'text-slate-600 dark:text-slate-400',
      icon: 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300',
    },
    success: {
      bg: 'bg-emerald-50 dark:bg-emerald-900/20',
      text: 'text-emerald-700 dark:text-emerald-300',
      label: 'text-emerald-600 dark:text-emerald-400',
      icon: 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-500',
    },
    danger: {
      bg: 'bg-red-50 dark:bg-red-900/20',
      text: 'text-red-700 dark:text-red-300',
      label: 'text-red-600 dark:text-red-400',
      icon: 'bg-red-50 dark:bg-red-900/20 text-red-500',
    },
    warning: {
      bg: 'bg-amber-50 dark:bg-amber-900/20',
      text: 'text-amber-700 dark:text-amber-300',
      label: 'text-amber-600 dark:text-amber-400',
      icon: 'bg-amber-50 dark:bg-amber-900/20 text-amber-500',
    },
    info: {
      bg: 'bg-blue-50 dark:bg-blue-900/20',
      text: 'text-blue-700 dark:text-blue-300',
      label: 'text-blue-600 dark:text-blue-400',
      icon: 'bg-blue-50 dark:bg-blue-900/20 text-blue-500',
    },
    primary: {
      bg: 'bg-primary-50 dark:bg-primary-900/20',
      text: 'text-primary-700 dark:text-primary-300',
      label: 'text-primary-600 dark:text-primary-400',
      icon: 'bg-primary-50 dark:bg-primary-900/20 text-primary-500',
    },
  };

  const sizes = {
    sm: { padding: 'p-3', value: 'text-lg', label: 'text-[10px]', icon: 20 },
    md: { padding: 'p-4', value: 'text-2xl', label: 'text-xs', icon: 24 },
    lg: { padding: 'p-5', value: 'text-3xl', label: 'text-sm', icon: 28 },
  };

  const variantClasses = variants[variant];
  const sizeClasses = sizes[size];

  return (
    <div
      className={`${variantClasses.bg} ${sizeClasses.padding} rounded-2xl border border-transparent transition-all ${className}`}
      {...props}
    >
      <div className="flex items-start justify-between mb-2">
        <p className={`${sizeClasses.label} font-bold uppercase tracking-wide ${variantClasses.label}`}>
          {label}
        </p>
        {icon && (
          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${variantClasses.icon}`}>
            <Icon name={icon} size={sizeClasses.icon} />
          </div>
        )}
      </div>
      <div className="flex items-end justify-between">
        <p className={`${sizeClasses.value} font-bold ${variantClasses.text}`}>
          {value}
        </p>
        {trend && (
          <span className={`text-xs font-bold ${variantClasses.label}`}>
            {trend}
          </span>
        )}
      </div>
    </div>
  );
};
