import React from 'react';
import { Icon } from './Icon';

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  variant?: 'default' | 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'ghost';
  shape?: 'circle' | 'rounded' | 'square';
  iconFilled?: boolean;
  label?: string;
}

export const IconButton: React.FC<IconButtonProps> = ({
  icon,
  size = 'md',
  variant = 'default',
  shape = 'circle',
  iconFilled = false,
  label,
  className = '',
  disabled = false,
  ...props
}) => {
  const sizes = {
    xs: { container: 'w-6 h-6', icon: 16 },
    sm: { container: 'w-8 h-8', icon: 18 },
    md: { container: 'w-10 h-10', icon: 20 },
    lg: { container: 'w-12 h-12', icon: 24 },
    xl: { container: 'w-14 h-14', icon: 26 },
    '2xl': { container: 'w-16 h-16', icon: 28 },
  };

  const variants = {
    default: 'bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-600',
    primary: 'bg-primary-500 text-white hover:bg-primary-600 dark:bg-primary-600 dark:hover:bg-primary-700',
    secondary: 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700',
    success: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-200 dark:hover:bg-emerald-800/40',
    danger: 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 hover:bg-red-200 dark:hover:bg-red-800/40',
    warning: 'bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 hover:bg-amber-200 dark:hover:bg-amber-800/40',
    ghost: 'bg-transparent text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800',
  };

  const shapes = {
    circle: 'rounded-full',
    rounded: 'rounded-xl',
    square: 'rounded-lg',
  };

  const currentSize = sizes[size];
  const variantClass = variants[variant];
  const shapeClass = shapes[shape];

  return (
    <button
      className={`${currentSize.container} ${shapeClass} ${variantClass} flex items-center justify-center transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
      disabled={disabled}
      aria-label={label || icon}
      {...props}
    >
      <Icon name={icon} size={currentSize.icon} filled={iconFilled} />
    </button>
  );
};
