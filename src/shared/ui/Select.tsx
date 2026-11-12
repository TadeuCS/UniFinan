import React, { useId } from 'react';
import { Icon } from './Icon';

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  fullWidth?: boolean;
  options: { value: string; label: string; group?: string }[];
}

export const Select: React.FC<SelectProps> = ({
  label,
  error,
  fullWidth = false,
  className = "",
  options,
  id,
  ...props
}) => {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const errorId = `${selectId}-error`;
  const baseStyles = "min-h-12 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl pl-4 pr-10 py-3 text-base text-slate-900 dark:text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 transition-all appearance-none";

  // Group options by group if present
  const groupedOptions = options.reduce((acc, option) => {
    const group = option.group || '';
    if (!acc[group]) acc[group] = [];
    acc[group].push(option);
    return acc;
  }, {} as Record<string, typeof options>);

  return (
    <div className={`${fullWidth ? 'w-full' : ''}`}>
      {label && (
        <label htmlFor={selectId} className="block text-sm font-medium text-slate-900 dark:text-slate-100 mb-2">
          {label}
        </label>
      )}
      <div className="relative">
        <select
          id={selectId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={`${baseStyles} ${fullWidth ? 'w-full' : ''} ${error ? 'border-danger-700 dark:border-danger-400' : ''} ${className}`}
          {...props}
        >
          {Object.entries(groupedOptions).map(([group, opts]) => (
            group ? (
              <optgroup key={group} label={group}>
                {opts.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </optgroup>
            ) : (
              opts.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))
            )
          ))}
        </select>
        <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-600 dark:text-slate-400">
          <Icon name="expand_more" size={18} />
        </div>
      </div>
      {error && (
        <p id={errorId} className="flex items-center gap-1 text-xs text-danger-700 dark:text-danger-400 mt-1">
          <span className="material-symbols-rounded text-base" aria-hidden="true">error</span>
          {error}
        </p>
      )}
    </div>
  );
};