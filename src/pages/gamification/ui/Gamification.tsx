import React, { useMemo, useState } from 'react';
import { useApp } from '@app/providers/AppProvider';
import { Icon, Button, Badge, Card } from '@shared/ui';
import { useMoney } from '@shared/hooks/useMoney';
import { getGamificationAdvice } from '@shared/api/geminiService';
import { POINTS_PER_LEVEL, isInvoiceSettlement, isAdjustment } from '@shared/lib/finance';
import { dayOf, monthRange, parseLocalDate } from '@shared/lib/date';

const AI_ERROR_PREFIX = 'Não foi possível';

export const Gamification: React.FC = () => {
  const context = useApp();
  const { gamification, transactions, setSuggestedReward } = context;
  const { money } = useMoney();
  const [loadingAI, setLoadingAI] = useState(false);
  const [aiError, setAiError] = useState('');

  const handleAskAI = async () => {
    setLoadingAI(true);
    setAiError('');
    const advice = await getGamificationAdvice(context);
    if (advice.startsWith(AI_ERROR_PREFIX)) setAiError('Não foi possível gerar a sugestão agora. Tente novamente mais tarde.');
    else setSuggestedReward(advice);
    setLoadingAI(false);
  };

  // Nivel, sequencia e conquistas vem derivados do provider (gamification.*)
  const intoLevel = gamification.totalPoints % POINTS_PER_LEVEL;
  const progressToNextLevel = (intoLevel / POINTS_PER_LEVEL) * 100;
  const missing = POINTS_PER_LEVEL - intoLevel;

  // Economia do mes: entradas - saidas pagas, sem transferencias, faturas e pagamentos de fatura
  const monthlySavings = useMemo(() => {
    const { start, next } = monthRange(new Date());
    return transactions.reduce((acc, t) => {
      if (t.status !== 'COMPLETED' || t.type === 'TRANSFER' || isInvoiceSettlement(t) || isAdjustment(t)) return acc;
      const d = parseLocalDate(dayOf(t.date));
      if (d < start || d >= next) return acc;
      return acc + (t.type === 'INCOME' ? t.amount : -t.amount);
    }, 0);
  }, [transactions]);

  const unlockedCount = gamification.achievements.filter(a => a.unlocked).length;

  return (
    <div className="space-y-4 pb-20 animate-fade-in">
      <header className="pt-2">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Conquistas</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">Acompanhe seu nível, sua sequência e o que já desbloqueou.</p>
      </header>

      <Card padding="md" rounded="lg" aria-label="Nível" className="space-y-3">
        <div className="flex items-center gap-4">
          <div aria-hidden="true" className="size-14 rounded-full bg-accent-100 dark:bg-accent-500/15 text-accent-700 dark:text-accent-400 flex items-center justify-center">
            <Icon name="military_tech" size={30} filled />
          </div>
          <div className="flex-1">
            <p className="text-xl font-bold text-slate-900 dark:text-slate-100">Nível {gamification.level}</p>
            <p className="text-sm text-slate-600 dark:text-slate-400 tabular-nums">{gamification.totalPoints.toLocaleString('pt-BR')} pontos no total</p>
          </div>
        </div>
        <div
          role="progressbar"
          aria-label={`Progresso para o nível ${gamification.level + 1}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progressToNextLevel)}
          className="h-2.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden"
        >
          <div className="h-full bg-accent-600 dark:bg-accent-500 rounded-full transition-all duration-500" style={{ width: `${progressToNextLevel}%` }} />
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-400 tabular-nums">
          Faltam <strong className="text-slate-900 dark:text-slate-100">{missing} pontos</strong> para o nível {gamification.level + 1}
        </p>
      </Card>

      <div className="grid grid-cols-2 gap-3">
        <Card padding="sm" rounded="lg" aria-label="Sequência" className="space-y-2">
          <span className="flex items-center gap-1.5 text-sm font-semibold text-warning-800 dark:text-warning-300">
            <Icon name="local_fire_department" size={20} filled />Sequência
          </span>
          <p className="text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {gamification.currentStreak} {gamification.currentStreak === 1 ? 'dia' : 'dias'}
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-400">Dias seguidos com lançamentos</p>
        </Card>
        <Card padding="sm" rounded="lg" aria-label="Economia do mês" className="space-y-2">
          <span className="flex items-center gap-1.5 text-sm font-semibold text-primary-800 dark:text-primary-400">
            <Icon name="savings" size={20} />Economia
          </span>
          <p className={`text-2xl font-bold tabular-nums ${monthlySavings >= 0 ? 'text-primary-700 dark:text-primary-400' : 'text-danger-700 dark:text-danger-400'}`}>
            {money(monthlySavings, { cents: false })}
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-400">Entradas menos saídas pagas neste mês</p>
        </Card>
      </div>

      <section aria-label="Recompensa da semana" className="rounded-card bg-accent-50 dark:bg-accent-500/15 p-4 flex gap-3 items-start">
        <div aria-hidden="true" className="size-11 shrink-0 rounded-xl bg-white dark:bg-slate-900 text-accent-600 dark:text-accent-400 flex items-center justify-center">
          <Icon name="redeem" />
        </div>
        <div className="flex-1 space-y-2">
          <h3 className="font-semibold text-accent-700 dark:text-accent-400">Recompensa da semana</h3>
          <p className="text-sm text-slate-900 dark:text-slate-100">
            {gamification.suggestedReward || 'Peça uma sugestão de pequeno mimo com base no seu progresso.'}
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Gerada por IA (Gemini) a partir de um resumo: total em investimentos, progresso das metas e pontos.
          </p>
          {aiError && <p role="alert" className="text-sm text-danger-700 dark:text-danger-400">{aiError}</p>}
          <Button variant="secondary" onClick={handleAskAI} disabled={loadingAI}>
            {loadingAI ? 'Analisando...' : gamification.suggestedReward ? 'Nova sugestão' : 'Sugerir recompensa'}
          </Button>
        </div>
      </section>

      <Card padding="none" rounded="lg" aria-label="Lista de conquistas" className="py-2">
        <div className="flex justify-between items-baseline px-4 py-2">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">Conquistas</h3>
          <span className="text-sm text-slate-600 dark:text-slate-400">{unlockedCount} de {gamification.achievements.length}</span>
        </div>
        <ul>
          {gamification.achievements.map(ach => (
            <li key={ach.id} className="flex items-center gap-3 px-4 py-2.5">
              <div
                aria-hidden="true"
                className={`size-11 shrink-0 rounded-xl flex items-center justify-center ${ach.unlocked ? 'bg-warning-100 text-warning-800 dark:bg-warning-500/15 dark:text-warning-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'}`}
              >
                <Icon name={ach.icon} size={22} filled={ach.unlocked} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{ach.name}</p>
                <p className="text-xs text-slate-600 dark:text-slate-400">{ach.description}</p>
              </div>
              <Badge variant={ach.unlocked ? 'success' : 'neutral'}>{ach.unlocked ? 'Desbloqueada' : 'Bloqueada'}</Badge>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
};
