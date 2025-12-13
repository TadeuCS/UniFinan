import React from 'react';

export interface SegmentedControlOption<T = string> {
  value: T;
  label: string;
  disabled?: boolean;
}

export interface SegmentedControlProps<T = string> {
  options: SegmentedControlOption<T>[];
  value: T;
  onChange: (_value: T) => void;
  variant?: 'default' | 'dark' | 'primary';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  className?: string;
}

export const SegmentedControl = <T extends string = string>({
  options,
  value,
  onChange,
  variant = 'default',
  size = 'md',
  fullWidth = false,
  className = '',
}: SegmentedControlProps<T>) => {
  const variants = {
    default: {
      container: 'bg-slate-100 dark:bg-slate-800',
      active: 'bg-white dark:bg-slate-700 shadow-sm text-slate-800 dark:text-white',
      inactive: 'text-slate-600 dark:text-slate-300',
    },
    dark: {
      container: 'bg-black/20',
      active: 'bg-white text-slate-800 shadow-sm',
      inactive: 'text-white/70 hover:text-white',
    },
    primary: {
      container: 'bg-primary-50 dark:bg-primary-900/20',
      active: 'bg-primary-600 dark:bg-primary-700 shadow-sm text-white',
      inactive: 'text-primary-700 dark:text-primary-300',
    },
  };

  const sizes = {
    sm: 'text-xs py-1 px-3',
    md: 'text-xs py-1.5 px-4',
    lg: 'text-sm py-2 px-5',
  };

  const variantClasses = variants[variant];
  const sizeClass = sizes[size];

  return (
    <div
      className={`flex ${variantClasses.container} p-1 rounded-xl ${
        fullWidth ? 'w-full' : ''
      } ${className}`}
    >
      {options.map((option) => (
        <button
          key={String(option.value)}
          type="button"
          onClick={() => !option.disabled && onChange(option.value)}
          disabled={option.disabled}
          className={`${sizeClass} rounded-lg font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
            fullWidth ? 'flex-1' : ''
          } ${
            value === option.value
              ? variantClasses.active
              : variantClasses.inactive
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
};
