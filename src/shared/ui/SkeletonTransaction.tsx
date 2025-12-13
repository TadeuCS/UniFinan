import React from 'react';

export const SkeletonTransaction: React.FC = () => {
  return (
    <div className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-50 dark:border-slate-700 shadow-sm animate-pulse">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="w-2 h-10 bg-slate-200 dark:bg-slate-700 rounded-full"></div>
          <div className="flex flex-col gap-2">
            <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-32"></div>
            <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded w-20"></div>
          </div>
        </div>
        <div className="h-5 bg-slate-200 dark:bg-slate-700 rounded w-16"></div>
      </div>
    </div>
  );
};

export const SkeletonTransactionList: React.FC<{ count?: number }> = ({ count = 5 }) => {
  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, index) => (
        <SkeletonTransaction key={index} />
      ))}
    </div>
  );
};