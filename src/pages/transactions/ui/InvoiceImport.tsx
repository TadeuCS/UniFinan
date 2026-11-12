import React, { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '@app/providers/AppProvider';
import { Badge, Button, EmptyState, Icon, IconButton, Input, Select } from '@shared/ui';
import { extractInvoiceFromPdf } from '@shared/api/geminiService';
import { useMoney } from '@shared/hooks';
import { dayOf, localDateToStorageISO, parseLocalDate, toLocalISODate } from '@shared/lib/date';

const MAX_PDF_BYTES = 10 * 1024 * 1024;

interface DraftItem {
    key: number;
    selected: boolean;
    description: string;
    amount: string;
    date: string; // AAAA-MM-DD
    categoryId: string;
    categoryIsDefault: boolean; // sem sugestão da IA: usa a 1ª categoria de despesa
    duplicate: boolean; // já existe lançamento igual neste cartão
}

type Step = 'pick' | 'loading' | 'error' | 'review';

export const InvoiceImport: React.FC = () => {
    const navigate = useNavigate();
    const { addTransaction, categories, creditCards, transactions } = useApp();
    const { money } = useMoney();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [cardId, setCardId] = useState('');
    const [file, setFile] = useState<File | null>(null);
    const [step, setStep] = useState<Step>('pick');
    const [error, setError] = useState('');
    const [items, setItems] = useState<DraftItem[]>([]);
    const [editingKey, setEditingKey] = useState<number | null>(null);
    const [isImporting, setIsImporting] = useState(false);

    const expenseCategories = useMemo(() => categories.filter(c => c.type === 'EXPENSE'), [categories]);
    const selectedCardId = cardId || creditCards[0]?.id || '';
    const card = creditCards.find(c => c.id === selectedCardId);

    const pickFile = (e: React.ChangeEvent<HTMLInputElement>) => {
        const f = e.target.files?.[0] || null;
        e.target.value = '';
        setError('');
        if (f && f.type !== 'application/pdf' && !f.name.toLowerCase().endsWith('.pdf')) {
            setFile(null);
            setError('O arquivo precisa ser um PDF.');
            return;
        }
        if (f && f.size > MAX_PDF_BYTES) {
            setFile(null);
            setError('O PDF tem mais de 10 MB.');
            return;
        }
        setFile(f);
        setStep('pick');
    };

    const guessCategory = (guess?: string): string => {
        if (!guess) return '';
        const g = guess.toLowerCase();
        return expenseCategories.find(c => c.name.toLowerCase().includes(g) || g.includes(c.name.toLowerCase()))?.id || '';
    };

    const readFile = (f: File) => new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Não foi possível abrir o arquivo.'));
        reader.onload = () => resolve(String(reader.result || '').split(',')[1] || '');
        reader.readAsDataURL(f);
    });

    const handleProcess = async () => {
        if (!file || !card) return;
        setStep('loading');
        setError('');
        try {
            const base64 = await readFile(file);
            if (!base64) throw new Error('O arquivo está vazio.');
            const found = await extractInvoiceFromPdf(base64);
            const fallbackCat = expenseCategories[0]?.id || '';
            const existing = transactions.filter(t => t.creditCardId === card.id);
            setItems(found.map((i, idx) => {
                const date = /^\d{4}-\d{2}-\d{2}$/.test(i.date) && toLocalISODate(parseLocalDate(i.date)) === i.date ? i.date : '';
                const duplicate = existing.some(t =>
                    dayOf(t.date) === date && Math.abs(t.amount - i.amount) < 0.005 &&
                    t.description.trim().toLowerCase() === i.description.trim().toLowerCase());
                const guessed = guessCategory(i.categoryGuess);
                return {
                    key: idx,
                    selected: !duplicate,
                    description: i.description,
                    amount: String(i.amount),
                    date,
                    categoryId: guessed || fallbackCat,
                    categoryIsDefault: !guessed,
                    duplicate,
                };
            }));
            setEditingKey(null);
            setStep('review');
        } catch (err) {
            setError(err instanceof Error && err.message ? err.message : 'Não conseguimos ler este PDF.');
            setStep('error');
        }
    };

    const update = (key: number, patch: Partial<DraftItem>) =>
        setItems(prev => prev.map(i => (i.key === key ? { ...i, ...patch } : i)));

    const valid = (i: DraftItem) => parseFloat(i.amount) > 0 && i.description.trim() !== '' && !!i.date && !!i.categoryId;
    const chosen = items.filter(i => i.selected);
    const total = chosen.reduce((s, i) => s + (parseFloat(i.amount) || 0), 0);
    const allSelected = items.length > 0 && chosen.length === items.length;
    const canImport = chosen.length > 0 && chosen.every(valid) && !!card && !isImporting;

    const handleImport = () => {
        if (!card || !canImport || isImporting) return;
        setIsImporting(true);
        chosen.forEach(i => {
            addTransaction({
                description: i.description.trim(),
                amount: parseFloat(i.amount),
                date: localDateToStorageISO(i.date),
                type: 'EXPENSE',
                categoryId: i.categoryId,
                accountId: card.linkedAccountId,
                creditCardId: card.id,
            }, { initialStatus: 'COMPLETED' });
        });
        navigate('/transactions');
    };

    const header = (
        <div className="flex items-center gap-2 mb-2">
            <IconButton icon="arrow_back" onClick={() => (step === 'review' ? setStep('pick') : navigate(-1))} variant="ghost" label="Voltar" />
            <div>
                <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">Importar fatura</h1>
                <p className="text-xs text-slate-600 dark:text-slate-400">Passo {step === 'review' ? 2 : 1} de 2</p>
            </div>
        </div>
    );

    if (creditCards.length === 0) {
        return (
            <div className="pb-20 space-y-4 animate-fade-in">
                {header}
                <EmptyState
                    icon="credit_card"
                    title="Nenhum cartão cadastrado"
                    description="Cadastre o cartão para importar os lançamentos da fatura nele."
                    action={<Button onClick={() => navigate('/new-credit-card')}>Cadastrar cartão</Button>}
                />
            </div>
        );
    }

    return (
        <div className="pb-24 space-y-4 animate-fade-in max-w-2xl mx-auto">
            {header}

            {step !== 'review' && (
                <>
                    <Select
                        label="Cartão da fatura"
                        fullWidth
                        value={selectedCardId}
                        onChange={e => setCardId(e.target.value)}
                        options={creditCards.map(c => ({ value: c.id, label: c.name }))}
                    />

                    <div>
                        <span className="block text-sm font-medium text-slate-900 dark:text-slate-100 mb-2">Arquivo PDF</span>
                        <input ref={fileInputRef} type="file" accept="application/pdf,.pdf" onChange={pickFile} className="hidden" id="pdf-upload" />
                        <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="w-full min-h-20 rounded-card border-2 border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 flex items-center gap-3 text-left"
                        >
                            <Icon name="picture_as_pdf" size={32} className="text-danger-700 dark:text-danger-400 shrink-0" />
                            <span className="min-w-0">
                                <span className="block text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                                    {file ? file.name : 'Escolher PDF da fatura'}
                                </span>
                                <span className="block text-sm text-slate-600 dark:text-slate-400">
                                    {file ? `${Math.max(1, Math.round(file.size / 1024))} KB` : 'Baixe no app do banco. Até 10 MB.'}
                                </span>
                            </span>
                        </button>
                    </div>

                    <p className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-400">
                        <Icon name="lock" size={18} className="mt-0.5 shrink-0" />
                        O PDF é enviado a um serviço de IA para extrair os itens. Nada é salvo antes da sua revisão.
                    </p>

                    {step === 'loading' && (
                        <p role="status" className="text-sm text-slate-700 dark:text-slate-300 text-center py-2">Lendo a fatura… pode levar até 30 segundos.</p>
                    )}
                    {error && (
                        <div role="alert" className="rounded-xl border border-danger-700 dark:border-danger-400 bg-danger-50 dark:bg-danger-500/15 p-3 flex items-start gap-2">
                            <Icon name="error" size={20} className="text-danger-700 dark:text-danger-400 shrink-0" />
                            <div>
                                <p className="text-sm font-semibold text-danger-700 dark:text-danger-400">Não conseguimos ler este PDF</p>
                                <p className="text-sm text-slate-800 dark:text-slate-200">{error}</p>
                                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">Nenhum lançamento foi criado. Você pode tentar de novo ou lançar as compras manualmente.</p>
                            </div>
                        </div>
                    )}

                    <Button fullWidth size="lg" onClick={handleProcess} disabled={!file || !card || step === 'loading'}>
                        {step === 'loading' ? 'Lendo…' : step === 'error' ? 'Tentar de novo' : 'Ler fatura'}
                    </Button>
                </>
            )}

            {step === 'review' && (
                <>
                    <div className="flex items-center justify-between gap-2">
                        <p className="text-sm text-slate-700 dark:text-slate-300" aria-live="polite">
                            {items.length} {items.length === 1 ? 'item encontrado' : 'itens encontrados'} · {money(total)} selecionados
                        </p>
                        <button
                            type="button"
                            className="min-h-11 px-2 text-sm font-semibold text-primary-700 dark:text-primary-400"
                            onClick={() => setItems(prev => prev.map(i => ({ ...i, selected: !allSelected })))}
                        >
                            {allSelected ? 'Desmarcar todos' : 'Marcar todos'}
                        </button>
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-400">Compras serão lançadas no cartão {card?.name}. Revise e edite antes de importar.</p>

                    <ul className="space-y-2">
                        {items.map(item => {
                            const editing = editingKey === item.key;
                            const cat = categories.find(c => c.id === item.categoryId);
                            return (
                                <li key={item.key} className={`rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-2 ${item.selected ? 'bg-white dark:bg-slate-900' : 'bg-slate-100 dark:bg-slate-950'}`}>
                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            role="checkbox"
                                            aria-checked={item.selected}
                                            aria-label={`Importar ${item.description}`}
                                            onClick={() => update(item.key, { selected: !item.selected })}
                                            className="size-11 flex items-center justify-center shrink-0 rounded-xl"
                                        >
                                            <Icon name={item.selected ? 'check_box' : 'check_box_outline_blank'} size={24} className={item.selected ? 'text-primary-700 dark:text-primary-400' : 'text-slate-600 dark:text-slate-400'} />
                                        </button>
                                        <div className="flex-1 min-w-0">
                                            <p className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100"><span className="truncate">{item.description}</span>{item.duplicate && <Badge variant="warning">Já lançado</Badge>}</p>
                                            <p className="text-xs text-slate-600 dark:text-slate-400">
                                                {item.date ? item.date.split('-').reverse().join('/') : 'Sem data'} · {cat?.name || 'Sem categoria'}{item.categoryIsDefault && cat ? ' (padrão)' : ''}
                                            </p>
                                        </div>
                                        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">{money(parseFloat(item.amount) || 0)}</span>
                                        <IconButton icon={editing ? 'expand_less' : 'edit'} variant="ghost" label={editing ? `Fechar edição de ${item.description}` : `Editar ${item.description}`} onClick={() => setEditingKey(editing ? null : item.key)} />
                                    </div>
                                    {editing && (
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                                            <Input label="Descrição" fullWidth value={item.description} onChange={e => update(item.key, { description: e.target.value })} />
                                            <Input label="Valor (R$)" type="number" inputMode="decimal" step="0.01" min="0" fullWidth value={item.amount} onChange={e => update(item.key, { amount: e.target.value })} />
                                            <Input label="Data da compra" type="date" fullWidth value={item.date} onChange={e => update(item.key, { date: e.target.value })} />
                                            <Select
                                                label="Categoria"
                                                fullWidth
                                                value={item.categoryId}
                                                onChange={e => update(item.key, { categoryId: e.target.value, categoryIsDefault: false })}
                                                options={[...expenseCategories.map(c => ({ value: c.id, label: c.name }))]}
                                            />
                                        </div>
                                    )}
                                </li>
                            );
                        })}
                    </ul>

                    {chosen.some(i => !valid(i)) && (
                        <p role="alert" className="text-sm text-danger-700 dark:text-danger-400">Há itens selecionados sem descrição, valor, data ou categoria. Edite ou desmarque.</p>
                    )}
                    <Button fullWidth size="lg" disabled={!canImport} onClick={handleImport}>
                        {chosen.length === 1 ? 'Importar 1 item' : `Importar ${chosen.length} itens`}
                    </Button>
                </>
            )}
        </div>
    );
};
