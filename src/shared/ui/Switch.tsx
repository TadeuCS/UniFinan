import React from 'react';

export interface SwitchProps {
  checked: boolean;
  onChange: (_checked: boolean) => void;
  size?: 'sm' | 'md' | 'lg';
  activeColor?: 'emerald' | 'indigo' | 'primary' | 'red' | 'blue';
  disabled?: boolean;
  className?: string;
}

export const Switch: React.FC<SwitchProps> = ({ 
  checked, 
  onChange, 
  size = 'md',
  activeColor = 'emerald',
  disabled = false,
  className = ''
}) => {
  
  const sizes = {
    sm: { container: 'w-9 h-5', toggle: 'w-3.5 h-3.5', translate: 'translate-x-4' },
    md: { container: 'w-10 h-6', toggle: 'w-4 h-4', translate: 'translate-x-4' },
    lg: { container: 'w-12 h-7', toggle: 'w-5 h-5', translate: 'translate-x-5' },
  };

  const colors = {
    emerald: 'bg-emerald-500',
    indigo: 'bg-indigo-600',
    primary: 'bg-primary-500',
    red: 'bg-red-500',
    blue: 'bg-blue-500',
  };

  const currentSize = sizes[size];
  const activeColorClass = colors[activeColor];
  const inactiveColor = 'bg-slate-300 dark:bg-slate-600';

  return (
    <div 
      onClick={() => !disabled && onChange(!checked)}
      className={`${currentSize.container} rounded-full p-1 transition-colors ${
        checked ? activeColorClass : inactiveColor
      } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'} ${className}`}
      role="switch"
      aria-checked={checked}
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
