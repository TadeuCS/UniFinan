import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '@app/providers/AppProvider';
import { Icon, EmptyState, Button, Modal, Input, Select, IconButton, Card } from '@shared/ui';
import { useMoney } from '@shared/hooks/useMoney';
import { toLocalISODate, dayOf, parseLocalDate, localDateToStorageISO } from '@shared/lib/date';
import { Goal } from '@shared/types';

const GOAL_ICONS: { icon: string; label: string }[] = [
  { icon: 'flight', label: 'Viagem' },
  { icon: 'home', label: 'Casa' },
  { icon: 'directions_car', label: 'Carro' },
  { icon: 'school', label: 'Estudos' },
  { icon: 'diamond', label: 'Joia' },
  { icon: 'beach_access', label: 'Praia' },
  { icon: 'computer', label: 'Computador' },
  { icon: 'fitness_center', label: 'Academia' },
  { icon: 'child_care', label: 'Filhos' },
  { icon: 'pets', label: 'Pets' },
  { icon: 'music_note', label: 'Música' },
  { icon: 'palette', label: 'Arte' },
  { icon: 'sports_soccer', label: 'Esporte' },
  { icon: 'sailing', label: 'Barco' },
  { icon: 'forest', label: 'Natureza' },
];

const formatDeadline = (iso: string) =>
  parseLocalDate(dayOf(iso)).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });

export const Goals: React.FC = () => {
  const { goals, addGoal, updateGoal, removeGoal, addGoalContribution, accounts, user } = useApp();
  const { money } = useMoney();
  const isAdmin = user?.role === 'ADMIN';

  // Formulario de meta (criar/editar)
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [monthlyContribution, setMonthlyContribution] = useState('');
  const [deadline, setDeadline] = useState('');
  const [selectedIcon, setSelectedIcon] = useState(GOAL_ICONS[0].icon);
  const [formError, setFormError] = useState('');

  // Exclusao
  const [goalToDelete, setGoalToDelete] = useState<Goal | null>(null);

  // Aporte
  const [selectedGoal, setSelectedGoal] = useState<Goal | null>(null);
  const [contributionAmount, setContributionAmount] = useState('');
  const [sourceAccountId, setSourceAccountId] = useState('');
  const [targetAccountId, setTargetAccountId] = useState('');
  const [contributionDate, setContributionDate] = useState(toLocalISODate());
  const [contributionError, setContributionError] = useState('');

  const sourceAccounts = useMemo(() => accounts.filter(a => a.type === 'CHECKING' || a.type === 'CASH'), [accounts]);
  const hasInvestmentAccount = accounts.some(a => a.type === 'INVESTMENT' || a.type === 'SAVINGS');

  // Contas padrao ao abrir o aporte
  useEffect(() => {
    if (!selectedGoal) return;
    const defaultSource = sourceAccounts[0];
    setSourceAccountId(defaultSource?.id ?? '');
    const defaultTarget = accounts.find(a => a.type === 'INVESTMENT' || a.type === 'SAVINGS')
      ?? accounts.find(a => a.id !== defaultSource?.id)
      ?? defaultSource;
    setTargetAccountId(defaultTarget?.id ?? '');
  }, [selectedGoal, accounts, sourceAccounts]);

  // Simulacao ao vivo
  const simulationText = useMemo(() => {
    const target = parseFloat(targetAmount);
    const monthly = parseFloat(monthlyContribution);
    if (!(target > 0 && monthly > 0)) return '';
    const saved = editingGoal?.currentAmount ?? 0;
    const remaining = Math.max(target - saved, 0);
    const monthsNeeded = Math.ceil(remaining / monthly);
    const estimated = new Date();
    estimated.setMonth(estimated.getMonth() + monthsNeeded);
    const when = estimated.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
    return `Guardando ${money(monthly, { forceShow: true })} por mês, você chega lá em ${monthsNeeded} ${monthsNeeded === 1 ? 'mês' : 'meses'} (aprox. ${when}).`;
  }, [targetAmount, monthlyContribution, editingGoal, money]);

  const resetForm = () => {
    setName('');
    setTargetAmount('');
    setMonthlyContribution('');
    setDeadline('');
    setSelectedIcon(GOAL_ICONS[0].icon);
    setFormError('');
  };

  const openCreate = () => {
    setEditingGoal(null);
    resetForm();
    setIsFormOpen(true);
  };

  const openEdit = (goal: Goal) => {
    setEditingGoal(goal);
    setName(goal.name);
    setTargetAmount(goal.targetAmount.toString());
    setMonthlyContribution(goal.monthlyContribution.toString());
    setDeadline(dayOf(goal.deadline));
    setSelectedIcon(goal.icon);
    setFormError('');
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingGoal(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const target = parseFloat(targetAmount);
    const monthly = parseFloat(monthlyContribution);
    if (!name.trim() || !deadline) {
      setFormError('Preencha o nome e o prazo da meta.');
      return;
    }
    if (!(target > 0) || !(monthly > 0)) {
      setFormError('O valor alvo e o valor mensal precisam ser maiores que zero.');
      return;
    }
    if (!editingGoal && deadline < toLocalISODate()) {
      setFormError('O prazo não pode estar no passado.');
      return;
    }
    const data = {
      name: name.trim(),
      targetAmount: target,
      monthlyContribution: monthly,
      deadline: localDateToStorageISO(deadline),
      icon: selectedIcon,
    };
    if (editingGoal) updateGoal({ ...editingGoal, ...data });
    else addGoal(data);
    closeForm();
    resetForm();
  };

  const confirmDelete = () => {
    if (goalToDelete) removeGoal(goalToDelete.id);
    setGoalToDelete(null);
  };

  const openContribution = (goal: Goal) => {
    setSelectedGoal(goal);
    setContributionAmount('');
    setContributionError('');
    setContributionDate(toLocalISODate());
  };

  const handleContributionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(contributionAmount);
    if (!selectedGoal || !sourceAccountId || !targetAccountId) {
      setContributionError('Escolha as contas de origem e destino.');
      return;
    }
    if (!(amount > 0)) {
      setContributionError('Informe um valor maior que zero.');
      return;
    }
    addGoalContribution(selectedGoal.id, amount, sourceAccountId, targetAccountId, localDateToStorageISO(contributionDate));
    setSelectedGoal(null);
  };

  const totalSaved = goals.reduce((sum, g) => sum + g.currentAmount, 0);

  return (
    <div className="space-y-4 pb-20 animate-fade-in">
      <div className="flex justify-between items-center min-h-11">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Metas</h2>
        {isAdmin && goals.length > 0 && (
          <Button variant="secondary" onClick={openCreate} icon={<Icon name="add" size={20} />}>Nova meta</Button>
        )}
      </div>

      {goals.length === 0 ? (
        <Card padding="none">
          <EmptyState
            icon="flag"
            title="Crie sua primeira meta"
            description={isAdmin
              ? 'Viagem, reserva de emergência, carro novo. Dizemos quanto guardar por mês para chegar lá no prazo.'
              : 'Ainda não há metas. Peça a um administrador da conta para criar a primeira.'}
            action={isAdmin ? <Button onClick={openCreate} icon={<Icon name="add" size={20} />}>Criar meta</Button> : undefined}
          />
        </Card>
      ) : (
        <>
          <div className="flex justify-between items-baseline px-1">
            <span className="text-sm text-slate-600 dark:text-slate-400">Guardado em {goals.length} {goals.length === 1 ? 'meta' : 'metas'}</span>
            <span className="text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100">{money(totalSaved)}</span>
          </div>
          {goals.map(goal => {
            const progress = goal.targetAmount > 0 ? Math.min((goal.currentAmount / goal.targetAmount) * 100, 100) : 0;
            const pct = Math.round(progress);
            return (
              <Card key={goal.id} padding="sm" rounded="lg" className="space-y-3">
                <div className="flex items-center gap-3">
                  <div aria-hidden="true" className="size-11 shrink-0 rounded-xl bg-accent-50 dark:bg-accent-500/15 text-accent-600 dark:text-accent-400 flex items-center justify-center">
                    <Icon name={goal.icon} size={24} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-slate-900 dark:text-slate-100 truncate">{goal.name}</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400">Prazo: {formatDeadline(goal.deadline)}</p>
                  </div>
                  <span className="text-base font-bold tabular-nums text-primary-700 dark:text-primary-400">{pct}%</span>
                  {isAdmin && (
                    <>
                      <IconButton icon="edit" variant="ghost" label={`Editar meta ${goal.name}`} onClick={() => openEdit(goal)} />
                      <IconButton icon="delete" variant="ghost" label={`Excluir meta ${goal.name}`} onClick={() => setGoalToDelete(goal)} className="text-danger-700 dark:text-danger-400" />
                    </>
                  )}
                </div>
                <div
                  role="progressbar"
                  aria-label={`Progresso de ${goal.name}`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={pct}
                  className="h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden"
                >
                  <div className="h-full bg-primary-700 dark:bg-primary-500 rounded-full transition-all duration-500" style={{ width: `${progress}%` }} />
                </div>
                <div className="flex justify-between text-sm tabular-nums">
                  <span><strong className="font-semibold">{money(goal.currentAmount)}</strong> <span className="text-slate-600 dark:text-slate-400">de {money(goal.targetAmount)}</span></span>
                  <span className="text-slate-600 dark:text-slate-400">{money(goal.monthlyContribution)}/mês</span>
                </div>
                <Button variant="secondary" fullWidth onClick={() => openContribution(goal)} icon={<Icon name="savings" size={20} />}>
                  Guardar dinheiro
                </Button>
              </Card>
            );
          })}
        </>
      )}

      {/* CRIAR / EDITAR META */}
      <Modal isOpen={isFormOpen} onClose={closeForm} title={editingGoal ? 'Editar meta' : 'Nova meta'}>
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <fieldset>
            <legend className="text-sm font-medium text-slate-900 dark:text-slate-100 mb-2">Ícone</legend>
            <div className="grid grid-cols-5 gap-2">
              {GOAL_ICONS.map(({ icon, label }) => (
                <button
                  key={icon}
                  type="button"
                  aria-pressed={selectedIcon === icon}
                  aria-label={label}
                  onClick={() => setSelectedIcon(icon)}
                  className={`min-h-11 rounded-xl flex items-center justify-center border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${
                    selectedIcon === icon
                      ? 'border-2 border-primary-700 bg-primary-50 text-primary-800 dark:bg-primary-500/15 dark:text-primary-400 dark:border-primary-500'
                      : 'border-slate-300 bg-white text-slate-700 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  <Icon name={icon} size={22} />
                </button>
              ))}
            </div>
          </fieldset>

          <Input fullWidth label="Nome da meta" value={name} onChange={e => setName(e.target.value)} placeholder="Ex.: Viagem para Portugal" />
          <Input fullWidth label="Valor alvo (R$)" type="number" inputMode="decimal" min="0" step="0.01" value={targetAmount} onChange={e => setTargetAmount(e.target.value)} placeholder="0,00" />
          <Input fullWidth label="Quanto guardar por mês (R$)" type="number" inputMode="decimal" min="0" step="0.01" value={monthlyContribution} onChange={e => setMonthlyContribution(e.target.value)} placeholder="0,00" />
          <Input fullWidth label="Prazo" type="date" min={editingGoal ? undefined : toLocalISODate()} value={deadline} onChange={e => setDeadline(e.target.value)} />

          {simulationText && (
            <p role="status" className="flex gap-2 items-start rounded-xl bg-primary-50 dark:bg-primary-500/15 p-3 text-sm text-primary-800 dark:text-primary-400">
              <Icon name="info" size={18} className="shrink-0" />
              <span>{simulationText}</span>
            </p>
          )}
          {formError && (
            <p role="alert" className="flex items-center gap-1 text-sm text-danger-700 dark:text-danger-400">
              <Icon name="error" size={16} />{formError}
            </p>
          )}
          <Button type="submit" fullWidth size="lg">{editingGoal ? 'Salvar alterações' : 'Criar meta'}</Button>
        </form>
      </Modal>

      {/* EXCLUIR META */}
      <Modal isOpen={!!goalToDelete} onClose={() => setGoalToDelete(null)} title="Excluir meta">
        <div className="space-y-4">
          <p className="text-sm text-slate-700 dark:text-slate-300">
            Excluir a meta <strong>{goalToDelete?.name}</strong>? Os aportes já feitos continuam registrados como transferências entre suas contas; o dinheiro não é devolvido.
          </p>
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={() => setGoalToDelete(null)}>Cancelar</Button>
            <Button variant="danger" className="flex-1" onClick={confirmDelete}>Excluir meta</Button>
          </div>
        </div>
      </Modal>

      {/* APORTE */}
      <Modal isOpen={!!selectedGoal} onClose={() => setSelectedGoal(null)} title={`Guardar em "${selectedGoal?.name ?? ''}"`}>
        <form onSubmit={handleContributionSubmit} className="space-y-4" noValidate>
          <p className="flex gap-2 items-start rounded-xl bg-warning-100 dark:bg-warning-500/15 p-3 text-sm text-warning-800 dark:text-warning-300">
            <Icon name="lock" size={18} className="shrink-0" />
            <span>O valor sai da conta de origem e vai para a conta de destino. Entra no progresso da meta, mas não conta como despesa.</span>
          </p>
          <Input fullWidth label="Valor do aporte (R$)" type="number" inputMode="decimal" min="0" step="0.01" value={contributionAmount} onChange={e => setContributionAmount(e.target.value)} placeholder="0,00" />
          <Input fullWidth label="Data" type="date" value={contributionDate} onChange={e => setContributionDate(e.target.value)} />
          {sourceAccounts.length === 0 ? (
            <p role="alert" className="text-sm text-danger-700 dark:text-danger-400">
              Nenhuma conta corrente ou dinheiro para debitar. Crie uma conta em Contas antes de guardar dinheiro.
            </p>
          ) : (
            <Select
              fullWidth
              label="Debitar de"
              value={sourceAccountId}
              onChange={e => setSourceAccountId(e.target.value)}
              options={sourceAccounts.map(a => ({ value: a.id, label: `${a.name} · ${money(a.balance)}` }))}
            />
          )}
          <Select
            fullWidth
            label="Guardar em"
            value={targetAccountId}
            onChange={e => setTargetAccountId(e.target.value)}
            options={accounts.map(a => ({
              value: a.id,
              label: `${a.name} (${a.type === 'INVESTMENT' || a.type === 'SAVINGS' ? 'Investimento' : 'Conta comum'})`,
            }))}
          />
          {!hasInvestmentAccount && (
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Dica: crie uma conta de Poupança ou Investimento em Contas para separar esse dinheiro.
            </p>
          )}
          {contributionError && (
            <p role="alert" className="flex items-center gap-1 text-sm text-danger-700 dark:text-danger-400">
              <Icon name="error" size={16} />{contributionError}
            </p>
          )}
          <Button type="submit" fullWidth size="lg" disabled={sourceAccounts.length === 0} icon={<Icon name="trending_up" />}>
            Confirmar aporte
          </Button>
        </form>
      </Modal>
    </div>
  );
};
