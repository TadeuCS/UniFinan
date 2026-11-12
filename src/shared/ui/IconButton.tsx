import React from 'react';
import { Icon } from './Icon';

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  variant?: 'default' | 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'ghost';
  shape?: 'circle' | 'rounded' | 'square';
  iconFilled?: boolean;
  /** Rotulo acessivel (aria-label) em pt-BR; recomendado em todo botao de icone. */
  label?: string;
}

// Rotulos pt-BR padrao por icone, usados quando `label` nao e informado (evita ler "arrow_back" em leitor de tela).
const DEFAULT_LABELS: Record<string, string> = {
  arrow_back: 'Voltar',
  close: 'Fechar',
  check: 'Confirmar',
  add: 'Adicionar',
  delete: 'Excluir',
  edit: 'Editar',
  qr_code_scanner: 'Escanear nota',
  hourglass_empty: 'Processando',
  keyboard_arrow_up: 'Mover para cima',
  keyboard_arrow_down: 'Mover para baixo',
  more_vert: 'Mais opções',
};

export const IconButton: React.FC<IconButtonProps> = ({
  icon,
  size = 'md',
  variant = 'default',
  shape = 'rounded',
  iconFilled = false,
  label,
  className = '',
  disabled = false,
  ...props
}) => {
  const sizes = {
    // alvo de toque minimo de 44px em todos os tamanhos
    xs: { container: 'size-11', icon: 16 },
    sm: { container: 'size-11', icon: 18 },
    md: { container: 'size-11', icon: 20 },
    lg: { container: 'size-12', icon: 24 },
    xl: { container: 'size-14', icon: 26 },
    '2xl': { container: 'size-16', icon: 28 },
  };

  const variants = {
    default: 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700',
    primary: 'bg-primary-700 text-white hover:bg-primary-800',
    secondary: 'bg-white border border-slate-300 dark:bg-slate-900 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800',
    success: 'bg-primary-100 dark:bg-primary-500/15 text-primary-800 dark:text-primary-400 hover:bg-primary-200 dark:hover:bg-primary-500/25',
    danger: 'bg-danger-100 dark:bg-danger-500/15 text-danger-700 dark:text-danger-400 hover:bg-danger-200 dark:hover:bg-danger-500/25',
    warning: 'bg-warning-100 dark:bg-warning-500/15 text-warning-800 dark:text-warning-300 hover:bg-warning-200 dark:hover:bg-warning-500/25',
    ghost: 'bg-transparent text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800',
  };

  const shapes = {
    circle: 'rounded-full',
    rounded: 'rounded-xl',
    square: 'rounded-lg',
  };

  const currentSize = sizes[size];
  const variantClass = variants[variant];
  const shapeClass = shapes[shape];

  return (
    <button
      className={`${currentSize.container} ${shapeClass} ${variantClass} flex items-center justify-center transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
      disabled={disabled}
      aria-label={label || DEFAULT_LABELS[icon] || icon}
      {...props}
    >
      <Icon name={icon} size={currentSize.icon} filled={iconFilled} />
    </button>
  );
};
