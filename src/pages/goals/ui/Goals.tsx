import React, { useState, useEffect } from 'react';
import { useApp } from '@app/providers/AppProvider';
import { Icon, EmptyState } from '@shared/ui';
import { Button } from '@shared/ui';
import { Modal } from '@shared/ui';
import { Goal } from '@shared/types';

const GOAL_ICONS = [
  'flight', 'home', 'directions_car', 'school', 'diamond', 
  'beach_access', 'computer', 'fitness_center', 'child_care', 'pets',
  'music_note', 'palette', 'sports_soccer', 'sailing', 'forest'
];

export const Goals: React.FC = () => {
  const { goals, addGoal, addGoalContribution, accounts, user } = useApp();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isContributionModalOpen, setIsContributionModalOpen] = useState(false);

  const isAdmin = user?.role === 'ADMIN';

  // Create Goal Form State
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [monthlyContribution, setMonthlyContribution] = useState('');
  const [deadline, setDeadline] = useState('');
  const [selectedIcon, setSelectedIcon] = useState(GOAL_ICONS[0]);

  // Contribution Form State
  const [selectedGoal, setSelectedGoal] = useState<Goal | null>(null);
  const [contributionAmount, setContributionAmount] = useState('');
  const [sourceAccountId, setSourceAccountId] = useState('');
  const [targetAccountId, setTargetAccountId] = useState('');
  const [contributionDate, setContributionDate] = useState(new Date().toISOString().split('T')[0]);

  // Simulation Feedback
  const [simulationText, setSimulationText] = useState('');

  // Setup default accounts when opening modal
  useEffect(() => {
    if (isContributionModalOpen && accounts.length > 0) {
        // Default Source: Checking Account
        const defaultSource = accounts.find(a => a.type === 'CHECKING') || accounts[0];
        setSourceAccountId(defaultSource.id);

        // Default Target: Investment or Savings
        const defaultTarget = accounts.find(a => a.type === 'INVESTMENT' || a.type === 'SAVINGS');
        if (defaultTarget) {
            setTargetAccountId(defaultTarget.id);
        } else if (accounts.length > 1) {
            setTargetAccountId(accounts.find(a => a.id !== defaultSource.id)?.id || '');
        }
    }
  }, [isContributionModalOpen, accounts]);

  // Auto-calculate logic
  useEffect(() => {
    const target = parseFloat(targetAmount);
    const monthly = parseFloat(monthlyContribution);

    if (target > 0 && monthly > 0) {
      const monthsNeeded = Math.ceil(target / monthly);
      const estimatedDate = new Date();
      estimatedDate.setMonth(estimatedDate.getMonth() + monthsNeeded);
      
      setSimulationText(`Guardando R$ ${monthly}, você realiza seu sonho em ${monthsNeeded} meses (aprox. ${estimatedDate.toLocaleDateString('pt-BR', {month: 'long', year: 'numeric'})}).`);
    } else {
      setSimulationText('');
    }
  }, [targetAmount, monthlyContribution]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !targetAmount || !monthlyContribution || !deadline) return;

    addGoal({
      name,
      targetAmount: parseFloat(targetAmount),
      monthlyContribution: parseFloat(monthlyContribution),
      deadline: new Date(deadline).toISOString(),
      icon: selectedIcon
    });

    setIsModalOpen(false);
    resetForm();
  };

  const handleContributionSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      if (!selectedGoal || !contributionAmount || !sourceAccountId || !targetAccountId) return;
      
      addGoalContribution(
          selectedGoal.id, 
          parseFloat(contributionAmount), 
          sourceAccountId, 
          targetAccountId, 
          new Date(contributionDate).toISOString()
      );

      setIsContributionModalOpen(false);
      setContributionAmount('');
      setSelectedGoal(null);
  };

  const openContributionModal = (goal: Goal) => {
      setSelectedGoal(goal);
      setContributionAmount(''); // Optionally pre-fill with monthlyContribution
      setContributionDate(new Date().toISOString().split('T')[0]);
      setIsContributionModalOpen(true);
  };

  const resetForm = () => {
    setName('');
    setTargetAmount('');
    setMonthlyContribution('');
    setDeadline('');
    setSelectedIcon(GOAL_ICONS[0]);
    setSimulationText('');
  };

  const investmentAccounts = accounts.filter(a => a.type === 'INVESTMENT' || a.type === 'SAVINGS');
  const hasInvestmentAccount = investmentAccounts.length > 0;

  return (
    <div className="space-y-6 pb-20 animate-fade-in">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Sonhos & Metas</h2>
        {isAdmin && (
            <button 
            onClick={() => setIsModalOpen(true)}
            className="bg-indigo-50 dark:bg-indigo-900/20 hover:bg-indigo-100 dark:hover:bg-indigo-800/30 text-indigo-600 dark:text-indigo-400 px-4 py-2 rounded-xl text-sm font-bold transition-colors flex items-center gap-2"
            >
            <Icon name="add" size={18} />
            Novo Sonho
            </button>
        )}
      </div>

      {goals.length === 0 ? (
        <div className="bg-white dark:bg-slate-800 rounded-3xl border border-dashed border-slate-200 dark:border-slate-700">
          <EmptyState
            icon="flag"
            title="Nenhum sonho registrado"
            description="Que tal planejar sua próxima viagem ou a casa própria?"
            action={isAdmin ? <Button onClick={() => setIsModalOpen(true)}>Criar Primeiro Objetivo</Button> : undefined}
          />
        </div>
      ) : (
        <div className="space-y-4">
          {goals.map(goal => {
            const progress = Math.min((goal.currentAmount / goal.targetAmount) * 100, 100);
            return (
              <div key={goal.id} className="bg-white dark:bg-slate-800 p-5 rounded-3xl shadow-sm dark:shadow-black/20 border border-slate-100 dark:border-slate-700 relative overflow-hidden transition-all active:scale-98">
                 <div className="flex justify-between items-start mb-4 relative z-10">
                   <div className="flex gap-4">
                     <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shadow-sm">
                       <Icon name={goal.icon} size={28} />
                     </div>
                     <div>
                       <h3 className="font-bold text-slate-800 dark:text-white">{goal.name}</h3>
                       <p className="text-xs text-slate-800 dark:text-slate-200 flex items-center gap-1">
                         <Icon name="event" size={12} />
                         Alvo: {new Date(goal.deadline).toLocaleDateString()}
                       </p>
                     </div>
                   </div>
                   <div className="text-right">
                     <span className="text-sm font-bold text-slate-700 dark:text-white block">{Math.round(progress)}%</span>
                   </div>
                 </div>
                 
                 <div className="relative z-10">
                   <div className="flex justify-between text-xs mb-2 font-medium">
                      <span className="text-emerald-600 dark:text-emerald-400">Guardado: R$ {goal.currentAmount.toLocaleString('pt-BR')}</span>
                      <span className="text-slate-400 dark:text-slate-400">Meta: R$ {goal.targetAmount.toLocaleString('pt-BR')}</span>
                   </div>
                   <div className="w-full bg-slate-100 dark:bg-slate-700 h-2.5 rounded-full overflow-hidden mb-3">
                      <div className="bg-gradient-to-r from-indigo-500 to-purple-500 h-full rounded-full transition-all duration-500" style={{ width: `${progress}%` }}></div>
                   </div>
                   
                   <div className="flex justify-between items-center mt-4">
                        <div className="flex items-center gap-2 text-xs text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/20 p-2 rounded-lg">
                            <Icon name="savings" size={16} />
                            <span>Meta: <strong>R$ {goal.monthlyContribution.toLocaleString('pt-BR')} / mês</strong></span>
                        </div>
                        <button 
                            onClick={(e) => { e.stopPropagation(); openContributionModal(goal); }}
                            className="bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-700 dark:hover:bg-indigo-800 text-white px-3 py-1.5 rounded-lg text-xs font-bold shadow-md shadow-indigo-200 dark:shadow-indigo-900/50 active:bg-indigo-700 dark:active:bg-indigo-800 flex items-center gap-1"
                        >
                            <Icon name="payments" size={16} />
                            Investir
                        </button>
                   </div>
                 </div>
                 
                 {/* Decorative background blob */}
                 <div className="absolute -bottom-10 -right-10 w-32 h-32 bg-indigo-500/5 dark:bg-indigo-500/10 rounded-full blur-2xl"></div>
              </div>
            );
          })}
        </div>
      )}

      {goals.length > 0 && (
        <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800 p-6 rounded-3xl text-center shadow-sm">
          <div className="flex justify-center mb-2">
            <div className="bg-white dark:bg-slate-800 p-2 rounded-full shadow-sm">
               <Icon name="psychology" className="text-emerald-600 dark:text-emerald-400" size={24} />
            </div>
          </div>
          <h3 className="font-bold text-emerald-800 dark:text-emerald-200 mb-1">Dica da IA</h3>
          <p className="text-xs text-emerald-700 dark:text-emerald-300 leading-relaxed">
            Com base nos seus gastos, se você reduzir R$ 50 em "Lazer", alcançará a meta "{goals[0]?.name}" 1 mês antes do previsto!
          </p>
        </div>
      )}

      {/* CREATE GOAL MODAL */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Novo Sonho">
        <form onSubmit={handleSubmit} className="space-y-5">
           
           {/* Icon Picker */}
           <div>
             <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase mb-2">Qual é o objetivo?</label>
             <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
               {GOAL_ICONS.map(icon => (
                 <button
                   key={icon}
                   type="button"
                   onClick={() => setSelectedIcon(icon)}
                   className={`flex-shrink-0 w-12 h-12 rounded-xl flex items-center justify-center transition-all ${
                     selectedIcon === icon 
                       ? 'bg-indigo-600 text-white shadow-md scale-105' 
                       : 'bg-slate-100 dark:bg-slate-700 text-slate-400 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-600'
                   }`}
                 >
                   <Icon name={icon} size={24} />
                 </button>
               ))}
             </div>
           </div>

           <div>
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase mb-2">Nome da Meta</label>
              <input 
                value={name} 
                onChange={e => setName(e.target.value)} 
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-xl p-3 text-slate-800 dark:text-white" 
                placeholder="Ex: Viagem para Europa" 
                required 
              />
           </div>

           <div>
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase mb-2">Quanto custa esse sonho?</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-400 font-bold">R$</span>
                <input 
                  type="number" 
                  value={targetAmount} 
                  onChange={e => setTargetAmount(e.target.value)} 
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-xl p-3 pl-10 text-slate-800 dark:text-white font-bold" 
                  placeholder="0,00" 
                  required 
                />
              </div>
           </div>

           <div>
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase mb-2">Quanto guardar por mês?</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-400 font-bold">R$</span>
                <input 
                  type="number" 
                  value={monthlyContribution} 
                  onChange={e => setMonthlyContribution(e.target.value)} 
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-xl p-3 pl-10 text-slate-800 dark:text-white" 
                  placeholder="0,00" 
                  required 
                />
              </div>
              {simulationText && (
                <div className="mt-2 p-3 bg-indigo-50 dark:bg-indigo-900/20 rounded-xl text-xs text-indigo-700 dark:text-indigo-300 flex gap-2 items-start">
                   <Icon name="auto_awesome" size={16} className="mt-0.5 shrink-0" />
                   <span>{simulationText}</span>
                </div>
              )}
           </div>

           <div>
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase mb-2">Data Limite (Deadline)</label>
              <input 
                type="date" 
                value={deadline} 
                onChange={e => setDeadline(e.target.value)} 
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-xl p-3 text-slate-800 dark:text-white" 
                required 
              />
           </div>

           <Button type="submit" fullWidth className="mt-4">Criar Meta</Button>
        </form>
      </Modal>

      {/* CONTRIBUTION MODAL */}
      <Modal isOpen={isContributionModalOpen} onClose={() => setIsContributionModalOpen(false)} title={`Investir em "${selectedGoal?.name}"`}>
          <form onSubmit={handleContributionSubmit} className="space-y-4">
              <div className="bg-amber-50 dark:bg-amber-900/20 p-3 rounded-xl border border-amber-100 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200 mb-2">
                  <p className="font-bold mb-1 flex items-center gap-1"><Icon name="lock" size={14} /> Dinheiro Guardado</p>
                  O valor será transferido para sua conta de Investimento/Poupança e <strong>não aparecerá</strong> no seu saldo de transações do dia a dia.
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase mb-2">Valor do Aporte</label>
                <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-400 font-bold">R$</span>
                    <input 
                        type="number" step="0.01"
                        value={contributionAmount} 
                        onChange={e => setContributionAmount(e.target.value)} 
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-xl p-3 pl-10 text-slate-800 dark:text-white font-bold text-lg" 
                        placeholder="0,00" 
                        required 
                    />
                </div>
              </div>

              <div>
                  <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase mb-2">Data do Lançamento</label>
                  <input 
                    type="date" 
                    value={contributionDate} 
                    onChange={e => setContributionDate(e.target.value)} 
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-xl p-3 text-slate-800 dark:text-white" 
                    required 
                  />
               </div>

              <div>
                  <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase mb-2">Debitar de (Origem)</label>
                  <select 
                    value={sourceAccountId} 
                    onChange={e => setSourceAccountId(e.target.value)} 
                    className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-xl p-3 text-slate-800 dark:text-white"
                    required
                  >
                      {accounts.filter(a => a.type === 'CHECKING' || a.type === 'CASH').map(acc => (
                          <option key={acc.id} value={acc.id}>{acc.name} (R$ {acc.balance.toLocaleString('pt-BR')})</option>
                      ))}
                  </select>
              </div>

              <div>
                  <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase mb-2">Guardar em (Destino)</label>
                  <select 
                    value={targetAccountId} 
                    onChange={e => setTargetAccountId(e.target.value)} 
                    className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-xl p-3 text-slate-800 dark:text-white"
                    required
                  >
                      {accounts.map(acc => (
                          <option key={acc.id} value={acc.id}>
                              {acc.name} ({acc.type === 'INVESTMENT' || acc.type === 'SAVINGS' ? 'Investimento' : 'Conta Comum'})
                          </option>
                      ))}
                  </select>
                  {!hasInvestmentAccount && (
                      <p className="text-[10px] text-red-400 dark:text-red-300 mt-1">
                          Recomendado: Crie uma conta do tipo "Investimento" ou "Poupança" no menu Contas para separar seu dinheiro.
                      </p>
                  )}
              </div>

              <div className="pt-2">
                  <Button type="submit" fullWidth icon={<Icon name="trending_up" />}>Confirmar Investimento</Button>
              </div>
          </form>
      </Modal>
    </div>
  );
};