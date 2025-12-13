import React from 'react';

export interface AvatarProps extends React.HTMLAttributes<HTMLDivElement> {
  src?: string;
  alt?: string;
  initial?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  color?: string;
  shape?: 'circle' | 'rounded' | 'square';
  badge?: React.ReactNode;
  fallbackIcon?: string;
}

export const Avatar: React.FC<AvatarProps> = ({
  src,
  alt = 'Avatar',
  initial,
  size = 'md',
  color = 'bg-slate-400',
  shape = 'circle',
  badge,
  fallbackIcon,
  className = '',
  ...props
}) => {
  const sizes = {
    xs: 'w-6 h-6 text-xs',
    sm: 'w-8 h-8 text-sm',
    md: 'w-10 h-10 text-base',
    lg: 'w-12 h-12 text-lg',
    xl: 'w-14 h-14 text-xl',
    '2xl': 'w-16 h-16 text-2xl',
  };

  const shapes = {
    circle: 'rounded-full',
    rounded: 'rounded-xl',
    square: 'rounded-lg',
  };

  const sizeClass = sizes[size];
  const shapeClass = shapes[shape];

  const getInitials = (text: string) => {
    return text
      .split(' ')
      .map((word) => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className={`relative inline-flex ${className}`} {...props}>
      <div
        className={`${sizeClass} ${shapeClass} flex items-center justify-center font-bold text-white shadow-sm overflow-hidden ${
          src ? '' : color
        }`}
      >
        {src ? (
          <img src={src} alt={alt} className="w-full h-full object-cover" />
        ) : initial ? (
          <span>{getInitials(initial)}</span>
        ) : fallbackIcon ? (
          <span className="material-symbols-rounded">{fallbackIcon}</span>
        ) : (
          <span className="material-symbols-rounded">person</span>
        )}
      </div>
      {badge && (
        <div className="absolute -bottom-0.5 -right-0.5">{badge}</div>
      )}
    </div>
  );
};
