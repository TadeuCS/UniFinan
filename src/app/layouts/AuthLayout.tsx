import React from 'react';
import { SuspenseOutlet } from './PageFallback';

export const AuthLayout: React.FC = () => {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 relative overflow-hidden flex flex-col items-center justify-center transition-colors duration-300">
       {/* Background Elements */}
       <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[30%] bg-emerald-500/10 dark:bg-emerald-500/5 rounded-full blur-3xl pointer-events-none"></div>
       <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[30%] bg-slate-900/5 dark:bg-primary-500/5 rounded-full blur-3xl pointer-events-none"></div>
       
       <div className="w-full max-w-md relative z-10">
         <SuspenseOutlet />
       </div>
    </div>
  );
};