import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'fab';
  fullWidth?: boolean;
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({ 
  children, 
  variant = 'primary', 
  fullWidth = false, 
  className = "", 
  icon,
  ...props 
}) => {
  const baseStyles = "flex items-center justify-center gap-2 font-medium transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none";
  
  const variants = {
    primary: "bg-primary-600 text-white shadow-lg shadow-primary-600/30 hover:bg-primary-700 rounded-full py-3 px-6",
    secondary: "bg-primary-100 text-primary-800 hover:bg-primary-200 rounded-full py-3 px-6",
    ghost: "bg-transparent text-slate-600 hover:bg-slate-100 rounded-lg py-2 px-4",
    fab: "fixed bottom-24 right-4 bg-primary-600 text-white shadow-xl shadow-primary-600/40 rounded-2xl w-14 h-14 z-50",
  };

  return (
    <button 
      className={`${baseStyles} ${variants[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {icon}
      {children}
    </button>
  );
};