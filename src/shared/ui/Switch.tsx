import React from 'react';

export interface SwitchProps {
  checked: boolean;
  onChange: (_checked: boolean) => void;
  size?: 'sm' | 'md' | 'lg';
  activeColor?: 'emerald' | 'indigo' | 'primary' | 'red' | 'blue';
  disabled?: boolean;
  className?: string;
  /** Rotulo acessivel do controle (opcional). */
  label?: string;
}

export const Switch: React.FC<SwitchProps> = ({ 
  checked, 
  onChange, 
  size = 'md',
  activeColor = 'emerald',
  disabled = false,
  className = '',
  label
}) => {
  
  const sizes = {
    sm: { container: 'w-9 h-5', toggle: 'w-3.5 h-3.5', translate: 'translate-x-4' },
    md: { container: 'w-10 h-6', toggle: 'w-4 h-4', translate: 'translate-x-4' },
    lg: { container: 'w-12 h-7', toggle: 'w-5 h-5', translate: 'translate-x-5' },
  };

  const colors = {
    emerald: 'bg-primary-700',
    indigo: 'bg-accent-600',
    primary: 'bg-primary-700',
    red: 'bg-danger-700',
    blue: 'bg-accent-600',
  };

  const currentSize = sizes[size];
  const activeColorClass = colors[activeColor];
  const inactiveColor = 'bg-slate-300 dark:bg-slate-700';

  return (
    <div 
      onClick={() => !disabled && onChange(!checked)}
      className={`relative before:absolute before:-inset-y-2.5 before:inset-x-0 before:content-[''] ${currentSize.container} rounded-full p-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 ${
        checked ? activeColorClass : inactiveColor
      } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'} ${className}`}
      role="switch"
      aria-checked={checked}
      aria-label={label}
      tabIndex={disabled ? -1 : 0}
      onKeyDown={(e) => {
        if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onChange(!checked);
        }
      }}
    >
      <div 
        className={`${currentSize.toggle} bg-white rounded-full shadow-sm transform transition-transform ${
          checked ? currentSize.translate : ''
        }`} 
      />
    </div>
  );
};
