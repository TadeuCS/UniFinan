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
}

export const Button: React.FC<ButtonProps> = ({ 
  children, 
  variant = 'primary', 
  fullWidth = false, 
  className = "", 
  icon,
  disableRipple = false,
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

  const baseStyles = "relative overflow-hidden flex items-center justify-center gap-2 font-medium transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none";
  
  const variants = {
    primary: "bg-primary-600 text-white shadow-lg shadow-primary-600/30 hover:bg-primary-700 rounded-full py-3 px-6",
    secondary: "bg-primary-100 text-primary-800 hover:bg-primary-200 rounded-full py-3 px-6",
    ghost: "bg-transparent text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg py-2 px-4",
    fab: "fixed bottom-24 right-4 bg-primary-600 text-white shadow-xl shadow-primary-600/40 rounded-2xl w-14 h-14 z-50",
    danger: "bg-danger-600 text-white shadow-lg shadow-danger-600/30 hover:bg-danger-700 rounded-full py-3 px-6",
    warning: "bg-warning-600 text-white shadow-lg shadow-warning-600/30 hover:bg-warning-700 rounded-full py-3 px-6",
  };

  return (
    <button 
      className={`${baseStyles} ${variants[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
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