import React from 'react';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'neutral' | 'primary' | 'success' | 'danger' | 'warning' | 'info';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  dot?: boolean;
  children?: React.ReactNode;
}

export const Badge: React.FC<BadgeProps> = ({
  variant = 'default',
  size = 'sm',
  dot = false,
  children,
  className = '',
  ...props
}) => {
  const variants = {
    default: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300',
    neutral: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300',
    primary: 'bg-primary-100 dark:bg-primary-500/15 text-primary-800 dark:text-primary-400',
    success: 'bg-primary-100 dark:bg-primary-500/15 text-primary-800 dark:text-primary-400',
    danger: 'bg-danger-100 dark:bg-danger-500/15 text-danger-700 dark:text-danger-400',
    warning: 'bg-warning-100 dark:bg-warning-500/15 text-warning-800 dark:text-warning-300',
    info: 'bg-accent-100 dark:bg-accent-500/15 text-accent-700 dark:text-accent-400',
  };

  const sizes = {
    xs: 'text-xs px-1.5 py-0.5',
    sm: 'text-xs px-2 py-1',
    md: 'text-xs px-2.5 py-1',
    lg: 'text-sm px-3 py-1.5',
  };

  const dotSizes = {
    xs: 'w-1.5 h-1.5',
    sm: 'w-2 h-2',
    md: 'w-2.5 h-2.5',
    lg: 'w-3 h-3',
  };

  if (dot) {
    return (
      <span
        className={`${dotSizes[size]} ${variants[variant]} rounded-full inline-block ${className}`}
        {...props}
      />
    );
  }

  return (
    <span
      className={`${sizes[size]} ${variants[variant]} rounded-full font-semibold inline-flex items-center justify-center ${className}`}
      {...props}
    >
      {children}
    </span>
  );
};
