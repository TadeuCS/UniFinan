import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  fullWidth?: boolean;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  fullWidth = false,
  className = "",
  ...props
}) => {
  const baseStyles = "bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-medium text-slate-700 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-green-500 dark:focus:ring-green-400 transition-all";

  return (
    <div className={`${fullWidth ? 'w-full' : ''}`}>
      {label && (
        <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase mb-2">
          {label}
        </label>
      )}
      <input
        className={`${baseStyles} ${fullWidth ? 'w-full' : ''} ${error ? 'border-danger-500 dark:border-danger-400' : ''} ${className}`}
        {...props}
      />
      {error && (
        <p className="text-xs text-danger-600 dark:text-danger-400 mt-1">{error}</p>
      )}
    </div>
  );
};