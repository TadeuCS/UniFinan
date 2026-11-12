import React, { useId } from 'react';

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
  id,
  ...props
}) => {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-error`;

  const baseStyles = "min-h-12 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 transition-all";

  return (
    <div className={`${fullWidth ? 'w-full' : ''}`}>
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-slate-900 dark:text-slate-100 mb-2">
          {label}
        </label>
      )}
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`${baseStyles} ${fullWidth ? 'w-full' : ''} ${error ? 'border-danger-700 dark:border-danger-400' : ''} ${className}`}
        {...props}
      />
      {error && (
        <p id={errorId} className="flex items-center gap-1 text-xs text-danger-700 dark:text-danger-400 mt-1">
          <span className="material-symbols-rounded text-base" aria-hidden="true">error</span>
          {error}
        </p>
      )}
    </div>
  );
};
