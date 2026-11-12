import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useApp } from '@app/providers/AppProvider';
import { Button, Icon, IconButton, Input, Modal, Select, Switch, CategorySelector, SegmentedControl } from '@shared/ui';
import { RecurrenceFrequency, TransactionType, TransactionOptions, TransactionStatus } from '@shared/types';
import { analyzeReceiptImage } from '@shared/api/geminiService';
import { useMoney } from '@shared/hooks';
import { dayOf, localDateToStorageISO, parseLocalDate, toLocalISODate } from '@shared/lib/date';
import { isInvoicePayment, round2 } from '@shared/lib/finance';

const TYPE_TONE: Record<TransactionType, { text: string; label: string; verb: string }> = {
  EXPENSE: { text: 'text-danger-700 dark:text-danger-400', label: 'Despesa', verb: 'despesa' },
  INCOME: { text: 'text-primary-700 dark:text-primary-400', label: 'Receita', verb: 'receita' },
  TRANSFER: { text: 'text-accent-600 dark:text-accent-400', label: 'Transferência', verb: 'transferência' },
};

const FREQUENCY_LABEL: Record<RecurrenceFrequency, string> = {
  DAILY: 'Diário', WEEKLY: 'Semanal', MONTHLY: 'Mensal', YEARLY: 'Anual',
};
const FREQUENCY_HORIZON: Record<RecurrenceFrequency, string> = {
  DAILY: '30 dias', WEEKLY: '26 semanas', MONTHLY: '12 meses', YEARLY: '3 anos',
};

type FieldErrors = Partial<Record<'amount' | 'account' | 'toAccount' | 'category' | 'date', string>>;

export const TransactionForm: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const { money } = useMoney();
  const {
    addTransaction, updateTransaction, deleteTransaction, addTransfer, addCategory,
    categories, accounts, creditCards, transactions,
  } = useApp();

  const urlType = searchParams.get('type');
  const initialType: TransactionType = urlType === 'INCOME' || urlType === 'TRANSFER' || urlType === 'EXPENSE' ? urlType : 'EXPENSE';

  const [type, setType] = useState<TransactionType>(initialType);
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [date, setDate] = useState(toLocalISODate());
  const [isCompleted, setIsCompleted] = useState(true);

  const [paymentMethod, setPaymentMethod] = useState<'ACCOUNT' | 'CREDIT_CARD'>('ACCOUNT');
  // Conta pré-selecionada por ?accountId= (botões Depositar/Transferir da conta); ignora ids inexistentes
  const paramAccountId = searchParams.get('accountId') || '';
  const validParamAccount = accounts.some(a => a.id === paramAccountId) ? paramAccountId : '';
  const [accountId, setAccountId] = useState(validParamAccount || accounts[0]?.id || '');
  const [creditCardId, setCreditCardId] = useState(creditCards?.[0]?.id || '');
  const [toAccountId, setToAccountId] = useState('');

  // Recorrência (só ao criar)
  const [isRecurringMode, setIsRecurringMode] = useState(false);
  const [recurrenceType, setRecurrenceType] = useState<'RECURRING' | 'INSTALLMENT'>('INSTALLMENT');
  const [frequency, setFrequency] = useState<RecurrenceFrequency>('MONTHLY');
  const [occurrences, setOccurrences] = useState(2);

  const [errors, setErrors] = useState<FieldErrors>({});
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');

  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deleteScope, setDeleteScope] = useState<'ONE' | 'SERIES'>('ONE');

  // Leitura de cupom por IA: só por gesto do usuário (nunca automático)
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // B24: o formulário de edição é preenchido uma vez por id; mudanças em `transactions` não o resetam.
  const loadedIdRef = useRef<string | null>(null);
  const editingTx = id ? transactions.find(t => t.id === id) : undefined;

  useEffect(() => {
    if (!id || loadedIdRef.current === id) return;
    const tx = transactions.find(t => t.id === id);
    if (!tx) return;
    loadedIdRef.current = id;
    setAmount(tx.amount.toString());
    setDescription(tx.description);
    setDate(dayOf(tx.date));
    setType(tx.type);
    setCategoryId(tx.categoryId);
    setIsCompleted(tx.status === 'COMPLETED');
    if (tx.toAccountId) setToAccountId(tx.toAccountId);
    if (tx.creditCardId) {
      setPaymentMethod('CREDIT_CARD');
      setCreditCardId(tx.creditCardId);
      setType('EXPENSE');
    } else {
      setPaymentMethod('ACCOUNT');
      setAccountId(tx.accountId);
    }
  }, [id, transactions]);

  // Conta padrão assim que as contas chegarem (carregamento assíncrono no modo real)
  useEffect(() => {
    if (!accountId && (validParamAccount || accounts[0])) setAccountId(validParamAccount || accounts[0].id);
  }, [accounts, accountId, validParamAccount]);

  // Destino padrão: primeira conta diferente da origem, enquanto o usuário não escolheu
  useEffect(() => {
    if (type !== 'TRANSFER') return;
    if (!toAccountId || toAccountId === accountId) {
      const other = accounts.find(a => a.id !== accountId);
      setToAccountId(other?.id || '');
    }
  }, [type, accountId, accounts, toAccountId]);

  useEffect(() => {
    if (paymentMethod === 'CREDIT_CARD') setType('EXPENSE');
  }, [paymentMethod]);

  const isEdit = !!id;
  const isSettlement = !!editingTx && isInvoicePayment(editingTx);
  const seriesCount = useMemo(() => {
    if (!editingTx?.parentTransactionId) return 0;
    return transactions.filter(t => t.parentTransactionId === editingTx.parentTransactionId).length;
  }, [editingTx, transactions]);

  const numericAmount = parseFloat(amount.replace(',', '.'));
  const installmentValue = isRecurringMode && recurrenceType === 'INSTALLMENT' && numericAmount > 0
    ? round2(numericAmount / occurrences) : 0;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIsScanning(true);
    setScanError('');
    const reader = new FileReader();
    reader.onerror = () => {
      setScanError('Não foi possível ler o arquivo.');
      setIsScanning(false);
    };
    reader.onloadend = async () => {
      const base64 = String(reader.result || '').split(',')[1];
      const result = base64 ? await analyzeReceiptImage(base64, file.type || 'image/jpeg') : null;
      if (result && (result.amount || result.description)) {
        if (result.amount) setAmount(String(result.amount));
        if (result.date && /^\d{4}-\d{2}-\d{2}$/.test(result.date)) setDate(result.date);
        if (result.description) setDescription(result.description);
        if (result.categoryGuess) {
          const guess = String(result.categoryGuess).toLowerCase();
          const cat = categories.find(c => c.type === 'EXPENSE' && c.name.toLowerCase().includes(guess));
          if (cat) { setType('EXPENSE'); setCategoryId(cat.id); }
        }
      } else {
        setScanError('Não foi possível ler a nota. Digite os dados manualmente.');
      }
      setIsScanning(false);
    };
    reader.readAsDataURL(file);
  };

  const validate = (): FieldErrors => {
    const e: FieldErrors = {};
    if (!(numericAmount > 0)) e.amount = 'Informe um valor maior que zero.';
    const isCredit = paymentMethod === 'CREDIT_CARD';
    if (type !== 'TRANSFER' && !isCredit && !accountId) e.account = 'Crie uma conta antes de lançar.';
    if (type !== 'TRANSFER' && isCredit && !creditCardId) e.account = 'Escolha um cartão.';
    if (type === 'TRANSFER') {
      if (!accountId) e.account = 'Escolha a conta de origem.';
      if (!toAccountId) e.toAccount = 'Escolha a conta de destino.';
      else if (toAccountId === accountId) e.toAccount = 'O destino deve ser diferente da origem.';
    }
    // Categoria obrigatória (também na edição). Mantém a original só se ainda valer para o tipo
    // (ou se for categoria de sistema, como fatura/pagamento, e o tipo não mudou).
    if (type !== 'TRANSFER') {
      const isValidCat = categories.some(c => c.id === categoryId && c.type === type);
      const keepsOriginal = !!editingTx && editingTx.type === type && editingTx.categoryId === categoryId && categoryId !== '';
      if (!isValidCat && !keepsOriginal) e.category = 'Escolha ou crie uma categoria.';
    }
    const realDate = /^\d{4}-\d{2}-\d{2}$/.test(date) && toLocalISODate(parseLocalDate(date)) === date;
    if (!realDate) e.date = 'Informe uma data válida.';
    return e;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const isCredit = paymentMethod === 'CREDIT_CARD';
    const finalAccountId = isCredit ? (creditCards.find(c => c.id === creditCardId)?.linkedAccountId || '') : accountId;
    const status: TransactionStatus = isCredit ? 'COMPLETED' : (isCompleted ? 'COMPLETED' : 'PENDING');
    const fallbackDescription = type === 'INCOME' ? 'Receita' : type === 'TRANSFER' ? 'Transferência' : 'Despesa';

    if (isEdit) {
      if (!editingTx) return;
      updateTransaction({
        ...editingTx,
        description: description.trim() || fallbackDescription,
        amount: numericAmount,
        date: localDateToStorageISO(date),
        type,
        categoryId: type === 'TRANSFER' ? editingTx.categoryId : categoryId,
        accountId: finalAccountId,
        creditCardId: isCredit ? creditCardId : undefined,
        toAccountId: type === 'TRANSFER' ? toAccountId : editingTx.toAccountId,
        status,
      });
      navigate(-1);
      return;
    }

    const options: TransactionOptions = {
      recurrence: isRecurringMode ? {
        enabled: true, type: recurrenceType, frequency,
        occurrences: recurrenceType === 'INSTALLMENT' ? occurrences : undefined,
        isInfinite: recurrenceType === 'RECURRING',
      } : undefined,
      initialStatus: status,
    };
    const storedDate = localDateToStorageISO(date);
    if (type === 'TRANSFER') {
      addTransfer(accountId, toAccountId, numericAmount, description.trim(), storedDate, options);
    } else {
      addTransaction({
        description: description.trim() || fallbackDescription,
        amount: numericAmount,
        date: storedDate,
        categoryId,
        accountId: finalAccountId,
        creditCardId: isCredit ? creditCardId : undefined,
        type,
      }, options);
    }
    navigate('/');
  };

  const handleDelete = () => {
    if (!id) return;
    deleteTransaction(id, deleteScope);
    setIsDeleteOpen(false);
    navigate(-1);
  };

  const tone = TYPE_TONE[type];
  const lockTransfer = isEdit && !!editingTx; // não troca transferência por outro tipo (e vice-versa) na edição
  const accountOptions = [
    ...accounts.map(a => ({ value: a.id, label: a.name, group: 'Contas' })),
    ...(type !== 'TRANSFER' ? creditCards.map(c => ({ value: c.id, label: c.name, group: 'Cartões de crédito' })) : []),
  ];
  const typeCategories = categories.filter(c => c.type === type);
  const paidLabel = type === 'INCOME' ? 'Já recebi' : 'Já paguei';
  const showStatus = paymentMethod === 'ACCOUNT' && type !== 'TRANSFER';

  if (isEdit && !editingTx && loadedIdRef.current !== id) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
        <div className="flex items-center gap-2 p-4">
          <IconButton icon="arrow_back" label="Voltar" variant="ghost" onClick={() => navigate(-1)} />
          <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">Editar transação</h1>
        </div>
        <div className="px-4 text-center py-16">
          <Icon name="search_off" size={40} className="mx-auto text-slate-500 mb-3" />
          <p className="text-base font-semibold text-slate-900 dark:text-slate-100">Transação não encontrada</p>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 mb-4">Ela pode ter sido excluída.</p>
          <Button onClick={() => navigate('/transactions')}>Ir para o extrato</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-8 bg-slate-50 dark:bg-slate-950 min-h-screen flex flex-col">
      {/* Cabeçalho */}
      <div className="flex items-center gap-2 px-4 py-3 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <IconButton icon="arrow_back" label="Voltar" variant="ghost" onClick={() => navigate(-1)} />
        <h1 className="flex-1 text-xl font-semibold text-slate-900 dark:text-slate-100">
          {isEdit ? 'Editar transação' : 'Nova transação'}
        </h1>
        {!isEdit && (
          <>
            <IconButton
              icon={isScanning ? 'hourglass_empty' : 'qr_code_scanner'}
              label={isScanning ? 'Lendo o cupom' : 'Ler cupom com a câmera'}
              variant="ghost"
              disabled={isScanning}
              onClick={() => fileInputRef.current?.click()}
            />
            <input ref={fileInputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFileChange} aria-label="Foto do cupom" />
          </>
        )}
      </div>

      <form onSubmit={handleSubmit} noValidate className="flex-1 w-full max-w-2xl mx-auto px-4 py-4 space-y-4">
        {searchParams.get('scan') === 'true' && !isEdit && !isScanning && (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full min-h-11 flex items-center justify-center gap-2 rounded-xl border border-accent-600 text-accent-700 dark:text-accent-400 font-semibold text-sm"
          >
            <Icon name="qr_code_scanner" size={20} /> Tirar foto do cupom
          </button>
        )}
        {isScanning && <p role="status" className="text-sm text-slate-600 dark:text-slate-400 text-center">Lendo o cupom…</p>}
        {scanError && <p role="alert" className="text-sm text-danger-700 dark:text-danger-400 text-center">{scanError}</p>}

        <SegmentedControl
          fullWidth
          options={[
            { value: 'EXPENSE', label: 'Despesa', disabled: lockTransfer && type === 'TRANSFER' },
            { value: 'INCOME', label: 'Receita', disabled: (lockTransfer && type === 'TRANSFER') || paymentMethod === 'CREDIT_CARD' },
            { value: 'TRANSFER', label: 'Transferência', disabled: paymentMethod === 'CREDIT_CARD' || (lockTransfer && type !== 'TRANSFER') },
          ]}
          value={type}
          onChange={(val) => {
            setType(val as TransactionType);
            setCategoryId(prev => (categories.some(c => c.id === prev && c.type === val) ? prev : ''));
            setErrors({});
          }}
        />

        {/* Valor */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-card py-6 px-4 text-center">
          <label htmlFor="tx-amount" className="block text-sm font-medium text-slate-900 dark:text-slate-100 mb-2">
            {isRecurringMode && recurrenceType === 'INSTALLMENT' ? 'Valor total' : 'Valor'}
          </label>
          <div className="flex items-center justify-center gap-2">
            <span className="text-2xl font-bold text-slate-600 dark:text-slate-400">R$</span>
            <input
              id="tx-amount"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              value={amount}
              onChange={e => setAmount(e.target.value)}
              placeholder="0,00"
              autoFocus={!isEdit}
              aria-invalid={errors.amount ? true : undefined}
              aria-describedby={errors.amount ? 'tx-amount-error' : undefined}
              className={`w-44 bg-transparent text-center text-4xl font-bold tabular-nums placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 rounded-xl ${tone.text}`}
            />
          </div>
          {errors.amount && (
            <p id="tx-amount-error" className="flex items-center justify-center gap-1 text-xs text-danger-700 dark:text-danger-400 mt-2">
              <Icon name="error" size={16} /> {errors.amount}
            </p>
          )}
          {installmentValue > 0 && (
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 tabular-nums">
              {occurrences}x de {money(installmentValue)}
            </p>
          )}
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-card p-4 space-y-5">
          <Input
            label="Descrição"
            fullWidth
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder={type === 'EXPENSE' ? 'Ex.: Mercado, Uber' : type === 'INCOME' ? 'Ex.: Salário, Venda' : 'Ex.: Reserva de emergência'}
          />

          {type !== 'TRANSFER' && (
            <div>
              <span id="tx-category-label" className="block text-sm font-medium text-slate-900 dark:text-slate-100 mb-2">Categoria</span>
              <CategorySelector
                categories={typeCategories}
                selected={categoryId}
                onSelect={(cid) => { setCategoryId(cid); setErrors(prev => ({ ...prev, category: undefined })); }}
                allowAdd
                onAddNew={() => setIsCategoryModalOpen(true)}
                addLabel="Nova"
              />
              {errors.category && (
                <p className="flex items-center gap-1 text-xs text-danger-700 dark:text-danger-400 -mt-2">
                  <Icon name="error" size={16} /> {errors.category}
                </p>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label={type === 'TRANSFER' ? 'Conta de origem' : 'Conta ou cartão'}
              fullWidth
              value={type !== 'TRANSFER' && paymentMethod === 'CREDIT_CARD' ? creditCardId : accountId}
              error={errors.account}
              onChange={e => {
                const val = e.target.value;
                if (type !== 'TRANSFER' && creditCards.some(c => c.id === val)) {
                  setPaymentMethod('CREDIT_CARD');
                  setCreditCardId(val);
                } else {
                  setPaymentMethod('ACCOUNT');
                  setAccountId(val);
                }
              }}
              options={accountOptions}
            />
            {type === 'TRANSFER' ? (
              <Select
                label="Conta de destino"
                fullWidth
                value={toAccountId}
                error={errors.toAccount}
                onChange={e => setToAccountId(e.target.value)}
                options={[{ value: '', label: 'Escolha…' }, ...accounts.filter(a => a.id !== accountId).map(a => ({ value: a.id, label: a.name }))]}
              />
            ) : (
              <Input label="Data" type="date" fullWidth value={date} error={errors.date} onChange={e => setDate(e.target.value)} />
            )}
          </div>
          {type === 'TRANSFER' && (
            <Input label="Data" type="date" fullWidth value={date} error={errors.date} onChange={e => setDate(e.target.value)} />
          )}
          {accounts.length === 0 && (
            <div className="flex items-center justify-between gap-3 rounded-xl bg-warning-100 dark:bg-warning-500/15 p-3">
              <p className="text-sm text-warning-800 dark:text-warning-300">Você ainda não tem nenhuma conta.</p>
              <Button type="button" variant="secondary" onClick={() => navigate('/new-account')}>Criar conta</Button>
            </div>
          )}
          {type !== 'TRANSFER' && paymentMethod === 'CREDIT_CARD' && (
            <p className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-400">
              <Icon name="credit_card" size={18} className="mt-0.5" />
              Compra no cartão não mexe no saldo da conta. O dinheiro sai quando você paga a fatura.
            </p>
          )}

          {showStatus && (
            <div className="flex items-center justify-between gap-3 min-h-11">
              <div>
                <p id="tx-paid-label" className="text-base font-semibold text-slate-900 dark:text-slate-100">{isCompleted ? paidLabel : 'Pendente'}</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">Desmarque para lançar como pendente</p>
              </div>
              <Switch checked={isCompleted} onChange={setIsCompleted} label={isCompleted ? paidLabel : 'Pendente'} />
            </div>
          )}
        </div>

        {/* Recorrência: sempre visível ao criar */}
        {!isEdit && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-card p-4 space-y-4">
            <div className="flex items-center justify-between gap-3 min-h-11">
              <div>
                <p className="text-base font-semibold text-slate-900 dark:text-slate-100">Repetir</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {isRecurringMode ? (recurrenceType === 'INSTALLMENT' ? 'Parcelado' : 'Fixo') : 'Não repete'}
                </p>
              </div>
              <Switch checked={isRecurringMode} onChange={setIsRecurringMode} size="lg" label="Repetir lançamento" />
            </div>

            {isRecurringMode && (
              <div className="space-y-4">
                <SegmentedControl
                  fullWidth
                  options={[{ value: 'INSTALLMENT', label: 'Parcelado' }, { value: 'RECURRING', label: 'Fixo' }]}
                  value={recurrenceType}
                  onChange={v => setRecurrenceType(v as 'RECURRING' | 'INSTALLMENT')}
                />

                {recurrenceType === 'INSTALLMENT' ? (
                  <>
                    <div className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-700 p-2">
                      <IconButton icon="remove" label="Menos uma parcela" variant="ghost" disabled={occurrences <= 2} onClick={() => setOccurrences(Math.max(2, occurrences - 1))} />
                      <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums" aria-live="polite">{occurrences} parcelas</span>
                      <IconButton icon="add" label="Mais uma parcela" variant="ghost" disabled={occurrences >= 60} onClick={() => setOccurrences(Math.min(60, occurrences + 1))} />
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      O valor informado é o total e será dividido em {occurrences} parcelas mensais. As parcelas futuras ficam pendentes.
                    </p>
                  </>
                ) : (
                  <>
                    <div>
                      <span className="block text-sm font-medium text-slate-900 dark:text-slate-100 mb-2">Frequência</span>
                      <div className="grid grid-cols-2 gap-2">
                        {(['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'] as const).map(freq => (
                          <button
                            key={freq}
                            type="button"
                            aria-pressed={frequency === freq}
                            onClick={() => setFrequency(freq)}
                            className={`min-h-11 text-sm font-semibold rounded-xl border transition-colors ${
                              frequency === freq
                                ? 'bg-accent-50 border-accent-600 text-accent-700 dark:bg-accent-500/15 dark:border-accent-400 dark:text-accent-400'
                                : 'bg-white border-slate-300 text-slate-700 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {FREQUENCY_LABEL[freq]}
                          </button>
                        ))}
                      </div>
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      Repete o mesmo valor. São criados lançamentos para os próximos {FREQUENCY_HORIZON[frequency]}.
                    </p>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {isEdit && editingTx && editingTx.parentTransactionId && (
          <p className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-400">
            <Icon name="repeat" size={18} className="mt-0.5" />
            {editingTx.installmentTotal
              ? `Parcela ${editingTx.installmentCurrent} de ${editingTx.installmentTotal}.`
              : 'Faz parte de uma série fixa.'}{' '}
            A edição altera só este lançamento.
          </p>
        )}

        <div className="pt-2 space-y-3">
          <Button type="submit" fullWidth size="lg">
            {isEdit ? 'Salvar alterações' : `Salvar ${tone.verb}`}
          </Button>
          {isEdit && (
            <Button type="button" variant="secondary" fullWidth onClick={() => { setDeleteScope('ONE'); setIsDeleteOpen(true); }}
              className="!text-danger-700 dark:!text-danger-400 !border-danger-700 dark:!border-danger-400">
              Excluir transação
            </Button>
          )}
        </div>
      </form>

      {/* Nova categoria */}
      <Modal isOpen={isCategoryModalOpen} onClose={() => setIsCategoryModalOpen(false)} title="Nova categoria">
        <div className="space-y-4">
          <Input label="Nome da categoria" fullWidth value={newCatName} onChange={e => setNewCatName(e.target.value)} autoFocus />
          <Button
            fullWidth
            disabled={!newCatName.trim()}
            onClick={() => {
              addCategory({ name: newCatName.trim(), icon: 'category', color: 'bg-slate-100 text-slate-800', type: type === 'TRANSFER' ? 'EXPENSE' : type });
              setIsCategoryModalOpen(false);
              setNewCatName('');
            }}
          >
            Criar
          </Button>
        </div>
      </Modal>

      {/* Confirmação de exclusão */}
      <Modal isOpen={isDeleteOpen} onClose={() => setIsDeleteOpen(false)} title="Excluir transação?">
        <div className="space-y-4">
          <p className="text-sm text-slate-700 dark:text-slate-300">
            {editingTx ? `"${editingTx.description}" será excluída e o saldo será ajustado.` : ''}
            {isSettlement ? ' As faturas pagas por este pagamento voltam a ficar em aberto.' : ''}
          </p>
          {seriesCount > 1 && (
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-slate-900 dark:text-slate-100 mb-2">O que excluir?</legend>
              {([['ONE', 'Só esta'], ['SERIES', `Toda a série (${seriesCount} lançamentos)`]] as const).map(([value, label]) => (
                <label key={value} className="flex items-center gap-3 min-h-11 px-3 rounded-xl border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 cursor-pointer">
                  <input type="radio" name="delete-scope" checked={deleteScope === value} onChange={() => setDeleteScope(value)} className="size-5 accent-primary-700" />
                  {label}
                </label>
              ))}
            </fieldset>
          )}
          <div className="flex gap-3">
            <Button variant="secondary" fullWidth onClick={() => setIsDeleteOpen(false)}>Cancelar</Button>
            <Button variant="danger" fullWidth onClick={handleDelete}>Excluir</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
