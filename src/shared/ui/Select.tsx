import React from 'react';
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
  ...props
}) => {
  const baseStyles = "bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-medium text-slate-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-green-500 dark:focus:ring-green-400 transition-all appearance-none";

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
        <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase mb-2">
          {label}
        </label>
      )}
      <div className="relative">
        <select
          className={`${baseStyles} ${fullWidth ? 'w-full' : ''} ${error ? 'border-danger-500 dark:border-danger-400' : ''} ${className}`}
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
        <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 dark:text-slate-800">
          <Icon name="expand_more" size={18} />
        </div>
      </div>
      {error && (
        <p className="text-xs text-danger-600 dark:text-danger-400 mt-1">{error}</p>
      )}
    </div>
  );
};