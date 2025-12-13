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
    elevated: 'bg-white dark:bg-slate-900 shadow-xl shadow-slate-200/50 dark:shadow-black/40',
    outlined: 'bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800',
    gradient: 'bg-white dark:bg-gradient-to-br dark:from-slate-800 dark:to-slate-900',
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
    lg: 'rounded-2xl',
    xl: 'rounded-3xl',
    '2xl': 'rounded-[2rem]',
    '3xl': 'rounded-[2.5rem]',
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
