// Regras financeiras puras (sem React, sem I/O). Usadas pelo AppProvider e por useFinancialStats.
import type { Account, CreditCard, GamificationState, Goal, Transaction, TransactionOptions } from '../types';
import { addPeriod, clampDayOfMonth, dayOf, monthRange, toLocalISODate, parseLocalDate, type DateFrequency } from './date';

export const round2 = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;

// --- Classificacao de transacoes de fatura -------------------------------------------------

/** Lancamento "Fatura X" gerado ao fechar o ciclo (memo do valor devido; nao movimenta saldo). */
export const isInvoiceBill = (t: Transaction): boolean => t.categoryId === 'bill';
/** Pagamento de fatura (saida real de caixa na conta). */
export const isInvoicePayment = (t: Transaction): boolean => t.categoryId === 'pay';
/** Ajuste manual de saldo (categoria 'adj'): corrige o saldo, nao e habito financeiro (sem pontos, sequencia, conquistas ou economia). */
export const isAdjustment = (t: Transaction): boolean => t.categoryId === 'adj';
export const isInvoiceSettlement = (t: Transaction): boolean => isInvoiceBill(t) || isInvoicePayment(t);

/** Cartao ao qual uma fatura/pagamento pertence (campo novo, ou descricao em dados antigos). */
export const invoiceCardIdOf = (t: Transaction, cards: CreditCard[]): string | undefined => {
  if (t.invoiceCardId) return t.invoiceCardId;
  // Sem id (dados antigos/modo real): descricao EXATA; nunca por prefixo ("Nubank" x "Nubank Black")
  if (isInvoiceBill(t)) return cards.find(c => t.description === `Fatura ${c.name}`)?.id;
  return undefined;
};

// --- Efeito em saldo -----------------------------------------------------------------------

export interface BalanceEffect { accountId: string; delta: number }

/**
 * Efeito REALIZADO de uma transacao nos saldos das contas.
 * - so conta se COMPLETED;
 * - compra no cartao nao mexe em saldo (so o pagamento da fatura mexe);
 * - "Fatura X" e apenas memo (o dinheiro sai no pagamento);
 * - TRANSFER debita a origem e credita `toAccountId` (se informado).
 */
export const balanceEffects = (t: Transaction): BalanceEffect[] => {
  if (t.status !== 'COMPLETED' || t.creditCardId || isInvoiceBill(t)) return [];
  const a = round2(t.amount);
  if (t.type === 'INCOME') return [{ accountId: t.accountId, delta: a }];
  if (t.type === 'EXPENSE') return [{ accountId: t.accountId, delta: -a }];
  const out: BalanceEffect[] = [{ accountId: t.accountId, delta: -a }];
  if (t.toAccountId) out.push({ accountId: t.toAccountId, delta: a });
  return out;
};

export const applyEffects = (accounts: Account[], effects: BalanceEffect[], sign: 1 | -1 = 1): Account[] => {
  if (effects.length === 0) return accounts;
  return accounts.map(acc => {
    const delta = effects.filter(e => e.accountId === acc.id).reduce((s, e) => s + e.delta, 0);
    return delta === 0 ? acc : { ...acc, balance: round2(acc.balance + sign * delta) };
  });
};

/** Troca `oldTx` por `newTx` nos saldos (reverte o efeito antigo e aplica o novo). null = nao existia/nao existe mais. */
export const replaceInBalances = (accounts: Account[], oldTx: Transaction | null, newTx: Transaction | null): Account[] => {
  let next = accounts;
  if (oldTx) next = applyEffects(next, balanceEffects(oldTx), -1);
  if (newTx) next = applyEffects(next, balanceEffects(newTx), 1);
  return next;
};

/** Efeito de caixa de um lancamento pendente numa conta liquida (projecao do saldo). */
export const pendingCashDelta = (t: Transaction, isLiquid: (accountId: string) => boolean): number => {
  if (t.status !== 'PENDING' || t.creditCardId) return 0;
  const a = t.amount;
  if (t.type === 'INCOME') return isLiquid(t.accountId) ? a : 0;
  if (t.type === 'EXPENSE') return isLiquid(t.accountId) ? -a : 0;
  let d = 0;
  if (isLiquid(t.accountId)) d -= a;
  if (t.toAccountId && isLiquid(t.toAccountId)) d += a;
  return d;
};

/** Efeito realizado de um lancamento COMPLETED apenas nas contas liquidas (saldo historico). */
export const realizedLiquidDelta = (t: Transaction, isLiquid: (accountId: string) => boolean): number =>
  balanceEffects(t).reduce((s, e) => s + (isLiquid(e.accountId) ? e.delta : 0), 0);

// --- Parcelamento e recorrencia ------------------------------------------------------------

const MAX_OCCURRENCES = 60;
/** Quantas ocorrencias gerar para recorrencia sem fim (nao ha geracao continua). */
export const INFINITE_HORIZON: Record<DateFrequency, number> = { DAILY: 30, WEEKLY: 26, MONTHLY: 12, YEARLY: 3 };

type IdGen = () => string;
const defaultId: IdGen = () => crypto.randomUUID();

/**
 * Expande uma transacao base conforme `options.recurrence`.
 * - INSTALLMENT: `amount` e o TOTAL; divide em N parcelas em centavos (o resto vai para a 1a).
 *   Descricao ganha " (i/N)"; installmentCurrent/installmentTotal preenchidos.
 * - RECURRING: repete o mesmo valor; N = occurrences, ou INFINITE_HORIZON se isInfinite.
 * A 1a ocorrencia usa o status da base; as seguintes nascem PENDING.
 * Todas recebem `parentTransactionId` = id da 1a (serie).
 */
export const expandRecurrence = (base: Transaction, options?: TransactionOptions, genId: IdGen = defaultId): Transaction[] => {
  const rec = options?.recurrence;
  if (!rec || !rec.enabled) return [base];
  const frequency: DateFrequency = rec.frequency || 'MONTHLY';
  const first = parseLocalDate(dayOf(base.date));

  if (rec.type === 'INSTALLMENT') {
    const n = Math.min(Math.max(Math.floor(rec.occurrences || 1), 1), MAX_OCCURRENCES);
    if (n === 1) return [base];
    const totalCents = Math.round(base.amount * 100);
    const per = Math.floor(totalCents / n);
    const remainder = totalCents - per * n;
    return Array.from({ length: n }, (_, i) => ({
      ...base,
      id: i === 0 ? base.id : genId(),
      amount: (per + (i === 0 ? remainder : 0)) / 100,
      description: `${base.description} (${i + 1}/${n})`,
      date: addPeriod(first, frequency, i).toISOString(),
      status: i === 0 ? base.status : 'PENDING',
      frequency,
      installmentCurrent: i + 1,
      installmentTotal: n,
      parentTransactionId: base.id
    }));
  }

  const n = rec.isInfinite
    ? INFINITE_HORIZON[frequency]
    : Math.min(Math.max(Math.floor(rec.occurrences || 1), 1), MAX_OCCURRENCES);
  return Array.from({ length: n }, (_, i) => ({
    ...base,
    id: i === 0 ? base.id : genId(),
    date: addPeriod(first, frequency, i).toISOString(),
    status: i === 0 ? base.status : 'PENDING',
    isRecurring: true,
    frequency,
    parentTransactionId: base.id
  }));
};

// --- Cartao de credito ---------------------------------------------------------------------

const endOfDay = (d: Date): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);

/** Compras no cartao dentro de (apos `afterExclusive`, ate `untilInclusive`]. Ignora fatura/pagamento. */
export const cardPurchasesInWindow = (cardId: string, txs: Transaction[], afterExclusive: Date, untilInclusive: Date): Transaction[] =>
  txs.filter(t => {
    if (t.creditCardId !== cardId || t.type !== 'EXPENSE' || isInvoiceSettlement(t)) return false;
    const d = parseLocalDate(dayOf(t.date));
    return d > afterExclusive && d <= untilInclusive;
  });

/** Valor da fatura aberta: compras do ciclo atual, com limite superior (B14: nao inclui ciclos futuros). */
export const openInvoiceAmount = (cardId: string, txs: Transaction[], prevCycleClosing: Date, cycleClosing: Date): number =>
  round2(cardPurchasesInWindow(cardId, txs, prevCycleClosing, cycleClosing).reduce((s, t) => s + t.amount, 0));

/** Gera as faturas ("Fatura X", PENDING) dos ciclos ja fechados que ainda nao tem lancamento. */
export const computeInvoiceBills = (
  cards: CreditCard[],
  txs: Transaction[],
  accounts: Account[],
  userId: string,
  today: Date = new Date(),
  genId: IdGen = defaultId
): Transaction[] => {
  const bills: Transaction[] = [];
  cards.forEach(card => {
    let lastClosed = clampDayOfMonth(today.getFullYear(), today.getMonth(), card.closingDay);
    if (today.getDate() < card.closingDay && lastClosed > today) {
      lastClosed = clampDayOfMonth(today.getFullYear(), today.getMonth() - 1, card.closingDay);
    }
    const closedEnd = endOfDay(lastClosed);
    const prevClosedEnd = endOfDay(clampDayOfMonth(lastClosed.getFullYear(), lastClosed.getMonth() - 1, card.closingDay));

    const dueMonthOffset = card.dueDay > card.closingDay ? 0 : 1;
    const due = clampDayOfMonth(lastClosed.getFullYear(), lastClosed.getMonth() + dueMonthOffset, card.dueDay);
    due.setHours(12, 0, 0, 0);
    const dueDay = toLocalISODate(due);

    const exists = txs.some(t =>
      isInvoiceBill(t) &&
      (t.invoiceCardId ? t.invoiceCardId === card.id : t.description === `Fatura ${card.name}`) &&
      dayOf(t.date) === dueDay
    );
    if (exists) return;

    const total = round2(cardPurchasesInWindow(card.id, txs, prevClosedEnd, closedEnd).reduce((s, t) => s + t.amount, 0));
    if (total <= 0) return;
    bills.push({
      id: genId(),
      description: `Fatura ${card.name}`,
      amount: total,
      date: due.toISOString(),
      type: 'EXPENSE',
      categoryId: 'bill',
      accountId: card.linkedAccountId || accounts[0]?.id || '',
      userId,
      status: 'PENDING',
      invoiceCardId: card.id
    });
  });
  return bills;
};

/** Estado anterior de uma fatura baixada por um pagamento (guardado no pagamento para poder reabrir). */
export interface SettledBill {
  id: string;
  /** Valor deste pagamento aplicado a fatura. */
  paid: number;
  /** true quando o pagamento so reduziu o valor da fatura (continua PENDING); false quando a quitou (status mudou). */
  partial: boolean;
  prevStatus: Transaction['status'];
  /** Legado: valor da fatura antes do pagamento (substituido por `paid`; so lido em dados antigos). */
  prevAmount?: number;
}

/**
 * Pagamento de fatura: quita as faturas PENDING do cartao, da mais antiga para a mais nova.
 * Fatura totalmente coberta vira COMPLETED; a ultima, se coberta so em parte, tem o valor reduzido
 * pelo que foi pago e continua PENDING. Retorna as transacoes atualizadas e o log do que mudou.
 */
export const settleInvoices = (
  txs: Transaction[], cards: CreditCard[], cardId: string, amount: number
): { transactions: Transaction[]; settled: SettledBill[] } => {
  const pending = txs
    .filter(t => isInvoiceBill(t) && t.status === 'PENDING' && invoiceCardIdOf(t, cards) === cardId)
    .sort((a, b) => dayOf(a.date).localeCompare(dayOf(b.date)));
  let remaining = round2(amount);
  const patch = new Map<string, Transaction>();
  const settled: SettledBill[] = [];
  for (const bill of pending) {
    if (remaining <= 0) break;
    if (remaining >= bill.amount) {
      settled.push({ id: bill.id, paid: bill.amount, partial: false, prevStatus: bill.status });
      patch.set(bill.id, { ...bill, status: 'COMPLETED', invoiceCardId: cardId });
      remaining = round2(remaining - bill.amount);
    } else {
      settled.push({ id: bill.id, paid: remaining, partial: true, prevStatus: bill.status });
      patch.set(bill.id, { ...bill, amount: round2(bill.amount - remaining), invoiceCardId: cardId });
      remaining = 0;
    }
  }
  return { transactions: txs.map(t => patch.get(t.id) ?? t), settled };
};

/**
 * Desfaz `settleInvoices` usando o log guardado no pagamento (excluir/reverter pagamento reabre as faturas).
 * Soma de volta so o que ESTE pagamento tirou (outros pagamentos parciais continuam valendo):
 * fatura 100, pagamentos 30 e 20, excluir o de 30 deixa 80. Pagamento que quitou a fatura volta a PENDING.
 */
export const reopenInvoices = (txs: Transaction[], settled: SettledBill[] | undefined): Transaction[] => {
  if (!settled || settled.length === 0) return txs;
  const byId = new Map(settled.map(s => [s.id, s]));
  return txs.map(t => {
    const s = byId.get(t.id);
    if (!s) return t;
    if (s.paid === undefined) return { ...t, amount: s.prevAmount ?? t.amount, status: s.prevStatus }; // log legado
    // `amount` de fatura PENDING = saldo em aberto; de COMPLETED = o que a ultima baixa quitou.
    if (t.status === 'COMPLETED') {
      // Outro pagamento quitou a fatura: ao remover este, volta a ficar em aberto so o que ESTE pagou.
      // Se foi o pagamento que quitou, volta a PENDING com o mesmo valor (que ele cobria).
      return { ...t, status: 'PENDING', amount: s.partial ? round2(s.paid) : t.amount };
    }
    // Fatura ja reaberta por outra exclusao: devolve o valor deste pagamento ao saldo em aberto.
    return { ...t, amount: round2(t.amount + s.paid) };
  });
};

/** Variacao do currentAmount de metas ao trocar `old` por `next` (aporte = goalId + COMPLETED). */
export const goalDeltas = (old: Transaction | null, next: Transaction | null): Map<string, number> => {
  const counted = (t: Transaction | null) => (t && t.goalId && t.status === 'COMPLETED' ? t.amount : 0);
  const out = new Map<string, number>();
  if (old?.goalId) out.set(old.goalId, (out.get(old.goalId) || 0) - counted(old));
  if (next?.goalId) out.set(next.goalId, (out.get(next.goalId) || 0) + counted(next));
  return out;
};

// --- Gamificacao ---------------------------------------------------------------------------

export const POINTS_PER_LEVEL = 1000;
/** Fonte unica do nivel: 1000 pontos por nivel. */
export const levelFromPoints = (points: number): number => Math.floor(Math.max(0, points) / POINTS_PER_LEVEL) + 1;

export const currentStreak = (txs: Transaction[], today: Date = new Date()): number => {
  const days = new Set(txs.filter(t => !isInvoiceSettlement(t) && !isAdjustment(t)).map(t => dayOf(t.date)));
  let cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12);
  if (!days.has(toLocalISODate(cursor))) cursor = addPeriod(cursor, 'DAILY', -1);
  let streak = 0;
  while (days.has(toLocalISODate(cursor))) {
    streak++;
    cursor = addPeriod(cursor, 'DAILY', -1);
  }
  return streak;
};

/** Recalcula nivel, sequencia e conquistas a partir dos dados (nada disso e gravado a mao). */
export const deriveGamification = (g: GamificationState, txs: Transaction[], _goals: Goal[], today: Date = new Date()): GamificationState => {
  const streak = currentStreak(txs, today);
  const { start, next } = monthRange(today);
  let income = 0;
  let expense = 0;
  txs.forEach(t => {
    if (t.status !== 'COMPLETED' || t.type === 'TRANSFER' || isInvoiceSettlement(t) || isAdjustment(t)) return;
    const d = parseLocalDate(dayOf(t.date));
    if (d < start || d >= next) return;
    if (t.type === 'INCOME') income += t.amount;
    else expense += t.amount;
  });
  const hasExpense = txs.some(t => t.type === 'EXPENSE' && !isInvoiceSettlement(t) && !isAdjustment(t));
  const saved10 = income > 0 && (income - expense) / income >= 0.1;
  const rules: Record<string, boolean> = { ac1: hasExpense, ac2: saved10, ac3: streak >= 30 };
  return {
    ...g,
    level: levelFromPoints(g.totalPoints),
    currentStreak: streak,
    achievements: g.achievements.map(a => ({ ...a, unlocked: a.unlocked || !!rules[a.id] }))
  };
};

/**
 * Excluir uma conta: remove os lancamentos dela e desfaz os efeitos que ficariam orfaos.
 * - pagamentos de fatura removidos reabrem as faturas que baixaram;
 * - aportes de meta removidos devolvem o valor ao `currentAmount`;
 * - transferencias recebidas de outras contas perdem o destino e seguem como lancamentos da origem.
 */
export const purgeAccount = (txs: Transaction[], goals: Goal[], accountId: string): { transactions: Transaction[]; goals: Goal[] } => {
  const removed = txs.filter(t => t.accountId === accountId);
  const removedIds = new Set(removed.map(t => t.id));
  const reopened = removed
    .filter(t => isInvoicePayment(t) && t.status === 'COMPLETED')
    .reduce((acc, t) => reopenInvoices(acc, t.settledBills), txs);
  const transactions = reopened
    .filter(t => !removedIds.has(t.id))
    .map(t => (t.toAccountId === accountId ? { ...t, toAccountId: undefined } : t));
  const back = new Map<string, number>();
  removed.forEach(t => goalDeltas(t, null).forEach((d, id) => back.set(id, (back.get(id) || 0) + d)));
  const nextGoals = goals.map(g => (back.has(g.id) ? { ...g, currentAmount: Math.max(0, round2(g.currentAmount + (back.get(g.id) || 0))) } : g));
  return { transactions, goals: nextGoals };
};
