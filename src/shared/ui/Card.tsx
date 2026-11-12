import React from 'react';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'flat' | 'elevated' | 'outlined' | 'gradient';
  padding?: 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  rounded?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl';
  children: React.ReactNode;
}

export const Card: React.FC<CardProps> = ({
  variant = 'elevated',
  padding = 'lg',
  rounded = '3xl',
  className = '',
  children,
  ...props
}) => {
  const variants = {
    flat: 'bg-white dark:bg-slate-900',
    elevated: 'bg-white border border-slate-200 dark:bg-slate-900 dark:border-slate-800',
    outlined: 'bg-white border border-slate-200 dark:bg-slate-900 dark:border-slate-800',
    // gradiente descontinuado: mapeado para outlined
    gradient: 'bg-white border border-slate-200 dark:bg-slate-900 dark:border-slate-800',
  };

  const paddings = {
    none: '',
    xs: 'p-2',
    sm: 'p-4',
    md: 'p-5',
    lg: 'p-6',
    xl: 'p-8',
  };

  const roundedClasses = {
    sm: 'rounded-lg',
    md: 'rounded-xl',
    lg: 'rounded-card',
    xl: 'rounded-card',
    '2xl': 'rounded-card',
    '3xl': 'rounded-card',
  };

  return (
    <div
      className={`${variants[variant]} ${paddings[padding]} ${roundedClasses[rounded]} transition-all ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};
