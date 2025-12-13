import React from 'react';
import { Icon } from './Icon';

export interface CategorySelectorOption {
  id: string;
  name: string;
  icon: string;
  color?: string;
}

export interface CategorySelectorProps {
  categories: CategorySelectorOption[];
  selected?: string;
  onSelect: (_id: string) => void;
  allowAdd?: boolean;
  onAddNew?: () => void;
  addLabel?: string;
  className?: string;
}

export const CategorySelector: React.FC<CategorySelectorProps> = ({
  categories,
  selected,
  onSelect,
  allowAdd = false,
  onAddNew,
  addLabel = 'Nova',
  className = '',
}) => {
  return (
    <div
      className={`flex gap-4 overflow-x-auto pb-4 -mx-2 px-2 no-scrollbar snap-x ${className}`}
    >
      {categories.map((category) => (
        <button
          key={category.id}
          type="button"
          onClick={() => onSelect(category.id)}
          className="flex flex-col items-center gap-2 min-w-[72px] snap-start group transition-all"
        >
          <div
            className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all shadow-sm ${
              selected === category.id
                ? 'bg-slate-800 dark:bg-white text-white dark:text-slate-900 scale-110 shadow-md'
                : `${
                    category.color || 'bg-slate-50 dark:bg-slate-800'
                  } text-slate-400 dark:text-slate-500 group-hover:bg-slate-100 dark:group-hover:bg-slate-700`
            }`}
          >
            <Icon name={category.icon} size={26} />
          </div>
          <span
            className={`text-[10px] font-bold truncate w-full text-center ${
              selected === category.id
                ? 'text-slate-800 dark:text-white'
                : 'text-slate-400 dark:text-slate-500'
            }`}
          >
            {category.name}
          </span>
        </button>
      ))}
      {allowAdd && onAddNew && (
        <button
          type="button"
          onClick={onAddNew}
          className="flex flex-col items-center gap-2 min-w-[72px] snap-start group"
        >
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center bg-slate-50 dark:bg-slate-800 text-slate-400 dark:text-slate-500 border-2 border-dashed border-slate-200 dark:border-slate-700 group-hover:border-slate-300 dark:group-hover:border-slate-600 transition-all">
            <Icon name="add" size={26} />
          </div>
          <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500">
            {addLabel}
          </span>
        </button>
      )}
    </div>
  );
};
