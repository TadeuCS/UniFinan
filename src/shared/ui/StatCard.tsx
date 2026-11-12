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
      text: 'text-slate-900 dark:text-slate-100',
      label: 'text-slate-600 dark:text-slate-400',
      icon: 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300',
    },
    success: {
      bg: 'bg-primary-50 dark:bg-primary-500/15',
      text: 'text-primary-800 dark:text-primary-400',
      label: 'text-primary-700 dark:text-primary-400',
      icon: 'bg-primary-100 dark:bg-primary-500/15 text-primary-700 dark:text-primary-400',
    },
    danger: {
      bg: 'bg-danger-50 dark:bg-danger-500/15',
      text: 'text-danger-700 dark:text-danger-400',
      label: 'text-danger-700 dark:text-danger-400',
      icon: 'bg-danger-100 dark:bg-danger-500/15 text-danger-700 dark:text-danger-400',
    },
    warning: {
      bg: 'bg-warning-50 dark:bg-warning-500/15',
      text: 'text-warning-800 dark:text-warning-300',
      label: 'text-warning-800 dark:text-warning-300',
      icon: 'bg-warning-100 dark:bg-warning-500/15 text-warning-800 dark:text-warning-300',
    },
    info: {
      bg: 'bg-accent-50 dark:bg-accent-500/15',
      text: 'text-accent-700 dark:text-accent-400',
      label: 'text-accent-700 dark:text-accent-400',
      icon: 'bg-accent-100 dark:bg-accent-500/15 text-accent-600 dark:text-accent-400',
    },
    primary: {
      bg: 'bg-primary-50 dark:bg-primary-500/15',
      text: 'text-primary-800 dark:text-primary-400',
      label: 'text-primary-700 dark:text-primary-400',
      icon: 'bg-primary-100 dark:bg-primary-500/15 text-primary-700 dark:text-primary-400',
    },
  };

  const sizes = {
    sm: { padding: 'p-3', value: 'text-lg', label: 'text-xs', icon: 20 },
    md: { padding: 'p-4', value: 'text-2xl', label: 'text-xs', icon: 24 },
    lg: { padding: 'p-5', value: 'text-3xl', label: 'text-sm', icon: 28 },
  };

  const variantClasses = variants[variant];
  const sizeClasses = sizes[size];

  return (
    <div
      className={`${variantClasses.bg} ${sizeClasses.padding} rounded-xl border border-transparent transition-all ${className}`}
      {...props}
    >
      <div className="flex items-start justify-between mb-2">
        <p className={`${sizeClasses.label} font-medium ${variantClasses.label}`}>
          {label}
        </p>
        {icon && (
          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${variantClasses.icon}`}>
            <Icon name={icon} size={sizeClasses.icon} />
          </div>
        )}
      </div>
      <div className="flex items-end justify-between">
        <p className={`${sizeClasses.value} font-bold tabular-nums ${variantClasses.text}`}>
          {value}
        </p>
        {trend && (
          <span className={`text-xs font-semibold ${variantClasses.label}`}>
            {trend}
          </span>
        )}
      </div>
    </div>
  );
};
