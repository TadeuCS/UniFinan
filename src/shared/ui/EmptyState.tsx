import React from 'react';
import { Icon } from './Icon';

export interface EmptyStateProps extends React.HTMLAttributes<HTMLDivElement> {
  icon: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  size = 'md',
  className = '',
  ...props
}) => {
  const sizes = {
    sm: {
      container: 'py-8',
      icon: 'w-12 h-12',
      iconSize: 24,
      title: 'text-sm',
      description: 'text-xs',
    },
    md: {
      container: 'py-12',
      icon: 'w-16 h-16',
      iconSize: 32,
      title: 'text-base',
      description: 'text-sm',
    },
    lg: {
      container: 'py-16',
      icon: 'w-20 h-20',
      iconSize: 40,
      title: 'text-lg',
      description: 'text-base',
    },
  };

  const sizeClasses = sizes[size];

  return (
    <div
      className={`text-center ${sizeClasses.container} flex flex-col items-center ${className}`}
      {...props}
    >
      <div
        className={`${sizeClasses.icon} bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center mb-4 text-slate-600 dark:text-slate-400`}
      >
        <Icon name={icon} size={sizeClasses.iconSize} />
      </div>
      <h3 className={`${sizeClasses.title} font-semibold text-slate-900 dark:text-slate-100 mb-1`}>
        {title}
      </h3>
      {description && (
        <p className={`${sizeClasses.description} text-slate-600 dark:text-slate-400 mb-4 max-w-sm`}>
          {description}
        </p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
};
