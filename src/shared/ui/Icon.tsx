import React from 'react';

interface IconProps {
  name: string;
  className?: string;
  size?: number;
  filled?: boolean;
  title?: string;
}

export const Icon: React.FC<IconProps> = ({ name, className = "", size = 24, filled = false, title }) => {
  return (
    <span 
      className={`material-symbols-rounded select-none ${className}`}
      style={{ 
        fontSize: `${size}px`,
        fontVariationSettings: `'FILL' ${filled ? 1 : 0}, 'wght' 400, 'GRAD' 0, 'opsz' 24`
      }}
      title={title}
      aria-hidden={title ? undefined : true}
    >
      {name}
    </span>
  );
};