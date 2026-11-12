import React, { useState } from 'react';
import { useApp } from '@app/providers/AppProvider';
import { Icon } from '@shared/ui';
import { Button } from '@shared/ui';
import { getGamificationAdvice } from '@shared/api/geminiService';

export const Gamification: React.FC = () => {
  const context = useApp();
  const { user, gamification, transactions, setSuggestedReward } = context;
  const [loadingAI, setLoadingAI] = useState(false);

  const handleAskAI = async () => {
    setLoadingAI(true);
    // Passing the entire context which matches AppState interface
    const advice = await getGamificationAdvice(context);
    setSuggestedReward(advice);
    setLoadingAI(false);
  };

  const progressToNextLevel = (gamification.totalPoints % 1000) / 10; // Simplified logic

  // Calculate Real Monthly Savings (Income - Expenses) for Current Month
  const today = new Date();
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();

  const monthlySavings = transactions
      .filter(t => {
          const d = new Date(t.date);
          return d.getMonth() === currentMonth && d.getFullYear() === currentYear && t.status === 'COMPLETED';
      })
      .reduce((acc, t) => {
          if (t.type === 'INCOME') return acc + t.amount;
          if (t.type === 'EXPENSE') return acc - t.amount;
          return acc;
      }, 0);

  return (
    <div className="space-y-6 pb-20">
      {/* Header */}
      <div className="text-center py-6">
        <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Conquistas do Casal</h2>
        <p className="text-slate-800 dark:text-slate-200 text-sm">Economizar juntos é mais divertido!</p>
      </div>

      {/* Level Card */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-lg shadow-amber-500/10 dark:shadow-black/20 border border-amber-100 dark:border-amber-800 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-amber-100 dark:bg-amber-900/30 rounded-full blur-3xl -mr-10 -mt-10 opacity-50"></div>
        
        <div className="relative z-10 flex flex-col items-center">
           <div className="w-20 h-20 bg-gradient-to-br from-amber-300 to-orange-400 rounded-full flex items-center justify-center text-white shadow-md mb-4">
             <Icon name="workspace_premium" size={40} filled />
           </div>
           <h3 className="text-xl font-bold text-slate-800 dark:text-white">Nível {gamification.level}</h3>
           <p className="text-amber-600 dark:text-amber-400 font-medium mb-4">{gamification.totalPoints} Pontos Totais</p>
           
           <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-3 mb-2">
             <div className="bg-amber-400 h-3 rounded-full transition-all duration-1000" style={{ width: `${progressToNextLevel}%` }}></div>
           </div>
           <p className="text-xs text-slate-400 dark:text-slate-400">Faltam {1000 - (gamification.totalPoints % 1000)} pontos para o próximo nível</p>
        </div>
      </div>

      {/* Streak */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-100 dark:border-slate-700 flex flex-col items-center">
           <Icon name="local_fire_department" className="text-orange-500 mb-2" size={32} filled />
           <span className="text-2xl font-bold text-slate-800 dark:text-white">{gamification.currentStreak}</span>
           <span className="text-xs text-slate-800 dark:text-slate-200 uppercase font-bold tracking-wide">Dias Seguidos</span>
        </div>
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-100 dark:border-slate-700 flex flex-col items-center">
           <Icon name="savings" className={`mb-2 ${monthlySavings >= 0 ? 'text-emerald-500' : 'text-red-500'}`} size={32} filled />
           <span className={`text-2xl font-bold ${monthlySavings >= 0 ? 'text-slate-800 dark:text-white' : 'text-red-600 dark:text-red-400'}`}>
               R$ {monthlySavings.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}
           </span>
           <span className="text-xs text-slate-800 dark:text-slate-200 uppercase font-bold tracking-wide">Economia Mês</span>
        </div>
      </div>

      {/* AI Reward Suggestion */}
      <div className="bg-gradient-to-br from-indigo-600 to-purple-700 rounded-3xl p-6 text-white shadow-xl shadow-indigo-500/30">
        <div className="flex items-start gap-4">
           <div className="bg-white/20 p-3 rounded-xl backdrop-blur-sm">
             <Icon name="auto_awesome" className="text-yellow-300" />
           </div>
           <div>
             <h3 className="font-bold text-lg mb-1">Recompensa da Semana</h3>
             <p className="text-indigo-100 text-sm leading-relaxed mb-4">
               {gamification.suggestedReward || "Clique abaixo para analisar seu desempenho e receber uma sugestão de prêmio!"}
             </p>
             <Button 
               onClick={handleAskAI} 
               disabled={loadingAI}
               className="bg-white text-indigo-700 hover:bg-indigo-50 border-none shadow-none text-sm py-2 px-4"
             >
               {loadingAI ? 'Analisando Finanças...' : 'Sugerir Recompensa'}
             </Button>
           </div>
        </div>
      </div>

      {/* Achievements */}
      <div>
        <h3 className="font-bold text-slate-700 dark:text-white mb-3 px-2">Conquistas</h3>
        <div className="space-y-2">
          {gamification.achievements.map(ach => (
            <div key={ach.id} className={`p-4 rounded-2xl flex items-center gap-4 border ${ach.unlocked ? 'bg-white dark:bg-slate-800 border-slate-100 dark:border-slate-700' : 'bg-slate-50 dark:bg-slate-900/50 border-transparent opacity-60'}`}>
              <div className={`w-12 h-12 rounded-full flex items-center justify-center ${ach.unlocked ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400' : 'bg-slate-200 dark:bg-slate-700 text-slate-400 dark:text-slate-400'}`}>
                <Icon name={ach.icon} filled={ach.unlocked} />
              </div>
              <div>
                <h4 className="font-bold text-slate-800 dark:text-white text-sm">{ach.name}</h4>
                <p className="text-xs text-slate-800 dark:text-slate-200">{ach.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};