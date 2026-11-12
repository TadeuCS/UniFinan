import React, { useState } from 'react';
import { hapticFeedback } from '@shared/utils';

interface Ripple {
  id: number;
  x: number;
  y: number;
  size: number;
}

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'fab' | 'danger' | 'warning';
  fullWidth?: boolean;
  icon?: React.ReactNode;
  disableRipple?: boolean;
  size?: 'md' | 'lg';
}

export const Button: React.FC<ButtonProps> = ({ 
  children, 
  variant = 'primary', 
  fullWidth = false, 
  className = "", 
  icon,
  disableRipple = false,
  size = 'md',
  onClick,
  ...props 
}) => {
  const [ripples, setRipples] = useState<Ripple[]>([]);

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    // Add haptic feedback for important actions
    if (variant === 'danger') {
      hapticFeedback.heavy();
    } else if (variant === 'warning') {
      hapticFeedback.medium();
    } else if (variant === 'primary') {
      hapticFeedback.light();
    }
    
    if (!disableRipple) {
      const button = event.currentTarget;
      const rect = button.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      const x = event.clientX - rect.left - size / 2;
      const y = event.clientY - rect.top - size / 2;
      
      const newRipple: Ripple = {
        id: Date.now(),
        x,
        y,
        size
      };
      
      setRipples(prev => [...prev, newRipple]);
      
      setTimeout(() => {
        setRipples(prev => prev.filter(ripple => ripple.id !== newRipple.id));
      }, 600);
    }
    
    onClick?.(event);
  };

  const baseStyles = "relative overflow-hidden flex items-center justify-center gap-2 font-semibold transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 disabled:opacity-50 disabled:pointer-events-none";
  
  const variants = {
    primary: "bg-primary-700 text-white hover:bg-primary-800 rounded-xl px-5 text-[15px]",
    secondary: "bg-white text-slate-900 border border-slate-300 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-100 dark:border-slate-700 dark:hover:bg-slate-800 rounded-xl px-5 text-[15px]",
    ghost: "bg-transparent text-slate-900 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl px-4 text-[15px]",
    fab: "fixed bottom-24 right-4 bg-primary-700 text-white hover:bg-primary-800 shadow-lg rounded-xl size-14 z-50",
    danger: "bg-danger-700 text-white hover:bg-danger-800 rounded-xl px-5 text-[15px]",
    warning: "bg-warning-700 text-white hover:bg-warning-800 rounded-xl px-5 text-[15px]",
  };

  const sizeStyles = variant === 'fab' ? '' : size === 'lg' ? 'min-h-13' : 'min-h-11';

  return (
    <button 
      className={`${baseStyles} ${variants[variant]} ${sizeStyles} ${fullWidth ? 'w-full' : ''} ${className}`}
      onClick={handleClick}
      {...props}
    >
      {ripples.map(ripple => (
        <span
          key={ripple.id}
          className="absolute rounded-full bg-white/30 animate-ping"
          style={{
            left: ripple.x,
            top: ripple.y,
            width: ripple.size,
            height: ripple.size,
          }}
        />
      ))}
      {icon}
      {children}
    </button>
  );
};