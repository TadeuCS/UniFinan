import React, { useMemo, useState } from 'react';
import { useApp } from '@app/providers/AppProvider';
import { Icon, Button, IconButton, Input, Modal, SegmentedControl, EmptyState } from '@shared/ui';
import { Category } from '@shared/types';
import { DEFAULT_CATEGORIES } from '@shared/config/constants';
import { PageHeader, CARD_CLASS } from './PageHeader';

const AVAILABLE_ICONS = ['restaurant', 'home', 'directions_car', 'attractions', 'payments', 'trending_up', 'shopping_bag', 'medical_services', 'school', 'pets', 'fitness_center', 'work', 'savings', 'flight', 'build', 'child_care', 'local_bar', 'movie', 'sports_esports', 'wifi', 'local_grocery_store', 'coffee', 'local_laundry_service', 'redeem'];

// Cores de categoria sao dados (gravadas na categoria), por isso ficam fora dos tokens.
const AVAILABLE_COLORS = [
  { name: 'Verde', class: 'bg-emerald-100 text-emerald-700' },
  { name: 'Azul', class: 'bg-blue-100 text-blue-700' },
  { name: 'Roxo', class: 'bg-purple-100 text-purple-700' },
  { name: 'Laranja', class: 'bg-orange-100 text-orange-700' },
  { name: 'Rosa', class: 'bg-pink-100 text-pink-700' },
  { name: 'Cinza', class: 'bg-zinc-100 text-zinc-700' },
  { name: 'Ciano', class: 'bg-cyan-100 text-cyan-700' },
  { name: 'Vermelho', class: 'bg-red-100 text-red-700' },
  { name: 'Amarelo', class: 'bg-yellow-100 text-yellow-800' },
  { name: 'Índigo', class: 'bg-indigo-100 text-indigo-700' },
];

type CatType = 'EXPENSE' | 'INCOME';

export const CategoriesView: React.FC = () => {
  const { categories, transactions, addCategory, updateCategory, deleteCategory, isDemoMode } = useApp();
  const [deleteError, setDeleteError] = useState('');
  const [tab, setTab] = useState<CatType>('EXPENSE');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [toDelete, setToDelete] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState(AVAILABLE_ICONS[0]);
  const [color, setColor] = useState(AVAILABLE_COLORS[0].class);
  const [type, setType] = useState<CatType>('EXPENSE');

  const usage = useMemo(() => {
    const map = new Map<string, number>();
    transactions.forEach(t => map.set(t.categoryId, (map.get(t.categoryId) || 0) + 1));
    return map;
  }, [transactions]);

  const list = categories.filter(c => c.type === tab);
  const count = (t: CatType) => categories.filter(c => c.type === t).length;

  const openNew = () => {
    setEditing(null);
    setName('');
    setIcon(AVAILABLE_ICONS[0]);
    setColor(AVAILABLE_COLORS[0].class);
    setType(tab);
    setIsModalOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setName(cat.name);
    setIcon(cat.icon);
    setColor(cat.color);
    setType(cat.type);
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    if (editing) updateCategory({ ...editing, name: trimmed, icon, color, type });
    else addCategory({ name: trimmed, icon, color, type });
    setTab(type);
    setIsModalOpen(false);
  };

  // No modo real as categorias padrao existem so em memoria: nao ha o que excluir no banco
  const isBuiltIn = (id: string) => !isDemoMode && DEFAULT_CATEGORIES.some(d => d.id === id);

  const confirmDelete = async () => {
    if (!toDelete) return;
    const target = toDelete;
    setToDelete(null);
    const ok = await deleteCategory(target.id);
    setDeleteError(ok ? '' : `Não foi possível excluir “${target.name}”. Categorias padrão não podem ser excluídas; tente de novo se o problema persistir.`);
  };

  const deleteUses = toDelete ? usage.get(toDelete.id) || 0 : 0;

  return (
    <div className="pb-20 space-y-4 animate-fade-in">
      <PageHeader title="Categorias" />

      <div role="tablist" aria-label="Tipo de categoria" className="grid grid-cols-2 border-b border-slate-200 dark:border-slate-800">
        {(['EXPENSE', 'INCOME'] as const).map(t => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={`min-h-12 text-base font-medium border-b-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${tab === t ? 'border-primary-700 text-primary-800 dark:text-primary-400 font-semibold' : 'border-transparent text-slate-600 dark:text-slate-400'}`}
          >
            {t === 'EXPENSE' ? 'Despesas' : 'Receitas'} ({count(t)})
          </button>
        ))}
      </div>

      {deleteError && <p role="alert" className="text-sm text-danger-700 dark:text-danger-400">{deleteError}</p>}

      {list.length === 0 ? (
        <div className={CARD_CLASS}>
          <EmptyState
            icon="category"
            title={tab === 'EXPENSE' ? 'Nenhuma categoria de despesa' : 'Nenhuma categoria de receita'}
            description="Crie categorias para organizar seus lançamentos."
            action={<Button onClick={openNew} icon={<Icon name="add" size={20} />}>Nova categoria</Button>}
          />
        </div>
      ) : (
        <ul className={`${CARD_CLASS} overflow-hidden divide-y divide-slate-200 dark:divide-slate-800`}>
          {list.map(cat => {
            const uses = usage.get(cat.id) || 0;
            return (
              <li key={cat.id} className="p-3 flex items-center gap-3">
                <div className={`size-11 rounded-xl flex items-center justify-center shrink-0 ${cat.color}`}><Icon name={cat.icon} size={20} /></div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-slate-900 dark:text-slate-100 truncate">{cat.name}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">{uses === 0 ? 'Sem lançamentos' : `${uses} ${uses === 1 ? 'lançamento' : 'lançamentos'}`}</p>
                </div>
                <IconButton icon="edit" variant="ghost" label={`Editar categoria ${cat.name}`} onClick={() => openEdit(cat)} />
                {isBuiltIn(cat.id)
                  ? <IconButton icon="lock" variant="ghost" label={`${cat.name} é categoria padrão e não pode ser excluída`} disabled />
                  : <IconButton icon="delete" variant="ghost" label={`Excluir categoria ${cat.name}`} onClick={() => { setDeleteError(''); setToDelete(cat); }} />}
              </li>
            );
          })}
        </ul>
      )}

      <Button fullWidth variant="secondary" onClick={openNew} icon={<Icon name="add" size={20} />}>Nova categoria</Button>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editing ? 'Editar categoria' : 'Nova categoria'}>
        <form onSubmit={handleSubmit} className="space-y-5">
          <SegmentedControl
            fullWidth
            value={type}
            onChange={setType}
            options={[{ value: 'EXPENSE', label: 'Despesa' }, { value: 'INCOME', label: 'Receita' }]}
          />
          <Input label="Nome" fullWidth value={name} onChange={e => setName(e.target.value)} maxLength={40} required />

          <fieldset>
            <legend className="text-sm font-medium text-slate-900 dark:text-slate-100 mb-2">Ícone</legend>
            <div className="grid grid-cols-6 gap-2">
              {AVAILABLE_ICONS.map(i => (
                <button
                  key={i}
                  type="button"
                  aria-label={`Ícone ${i.replace(/_/g, ' ')}`}
                  aria-pressed={icon === i}
                  onClick={() => setIcon(i)}
                  className={`size-11 rounded-xl flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${icon === i ? 'bg-primary-700 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'}`}
                >
                  <Icon name={i} size={20} />
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="text-sm font-medium text-slate-900 dark:text-slate-100 mb-2">Cor</legend>
            <div className="grid grid-cols-5 gap-2">
              {AVAILABLE_COLORS.map(c => (
                <button
                  key={c.name}
                  type="button"
                  aria-label={c.name}
                  aria-pressed={color === c.class}
                  onClick={() => setColor(c.class)}
                  className={`size-11 rounded-xl flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${c.class} ${color === c.class ? 'ring-2 ring-slate-900 dark:ring-slate-100' : ''}`}
                >
                  {color === c.class && <Icon name="check" size={20} />}
                </button>
              ))}
            </div>
          </fieldset>

          <Button type="submit" fullWidth>{editing ? 'Salvar' : 'Criar categoria'}</Button>
        </form>
      </Modal>

      <Modal isOpen={!!toDelete} onClose={() => setToDelete(null)} title="Excluir categoria?">
        {toDelete && deleteUses > 0 ? (
          <div className="space-y-4">
            <p className="text-sm text-slate-700 dark:text-slate-300">
              “{toDelete.name}” tem {deleteUses} {deleteUses === 1 ? 'lançamento' : 'lançamentos'}. Mude a categoria desses lançamentos antes de excluir.
            </p>
            <Button fullWidth variant="secondary" onClick={() => setToDelete(null)}>Entendi</Button>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-slate-700 dark:text-slate-300">A categoria “{toDelete?.name}” será removida. Essa ação não pode ser desfeita.</p>
            <div className="grid grid-cols-2 gap-3">
              <Button variant="secondary" onClick={() => setToDelete(null)}>Cancelar</Button>
              <Button variant="danger" onClick={confirmDelete}>Excluir</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
