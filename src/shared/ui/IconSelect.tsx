import React from 'react';
import { Icon } from './Icon';

export interface IconSelectProps {
  icons: string[];
  selected: string;
  onChange: (_icon: string) => void;
  columns?: 4 | 5 | 6 | 8;
  size?: 'sm' | 'md' | 'lg';
  color?: string;
  className?: string;
}

export const IconSelect: React.FC<IconSelectProps> = ({
  icons,
  selected,
  onChange,
  columns = 6,
  size = 'md',
  color = 'bg-primary-700 dark:bg-primary-700',
  className = '',
}) => {
  const gridColumns = {
    4: 'grid-cols-4',
    5: 'grid-cols-5',
    6: 'grid-cols-6',
    8: 'grid-cols-8',
  };

  const sizes = {
    sm: { button: 'p-2', icon: 18 },
    md: { button: 'p-3', icon: 24 },
    lg: { button: 'p-4', icon: 28 },
  };

  const sizeClasses = sizes[size];

  return (
    <div className={`grid ${gridColumns[columns]} gap-2 ${className}`}>
      {icons.map((icon) => (
        <button
          key={icon}
          type="button"
          onClick={() => onChange(icon)}
          aria-label={icon.replace(/_/g, ' ')}
          aria-pressed={selected === icon}
          className={`${sizeClasses.button} rounded-xl transition-all border-2 ${
            selected === icon
              ? `${color} text-white border-transparent scale-105`
              : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-transparent hover:bg-slate-100 dark:hover:bg-slate-700'
          }`}
        >
          <Icon name={icon} size={sizeClasses.icon} />
        </button>
      ))}
    </div>
  );
};
