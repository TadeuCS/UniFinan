import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { Icon } from '../ui/Icon';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { BANK_PROVIDERS } from '../../constants';
import { Category } from '../../types';

// Assets for category creation
const AVAILABLE_ICONS = [
  'restaurant', 'home', 'directions_car', 'attractions', 'payments', 
  'trending_up', 'shopping_bag', 'medical_services', 'school', 'pets', 
  'fitness_center', 'work', 'savings', 'flight', 'build', 'child_care',
  'local_bar', 'movie', 'sports_esports', 'wifi', 'local_grocery_store', 'coffee'
];

const AVAILABLE_COLORS = [
  { name: 'Laranja', class: 'bg-orange-100 text-orange-600' },
  { name: 'Azul', class: 'bg-blue-100 text-blue-600' },
  { name: 'Verde', class: 'bg-emerald-100 text-emerald-600' },
  { name: 'Roxo', class: 'bg-purple-100 text-purple-600' },
  { name: 'Rosa', class: 'bg-pink-100 text-pink-600' },
  { name: 'Cinza', class: 'bg-zinc-100 text-zinc-600' },
  { name: 'Ciano', class: 'bg-cyan-100 text-cyan-600' },
  { name: 'Vermelho', class: 'bg-red-100 text-red-600' },
];

// --- MEMBERS MANAGEMENT ---
export const MembersView: React.FC = () => {
  const { user, partner, generateInviteLink } = useApp();
  
  const handleInvite = async () => {
    const link = generateInviteLink();
    await navigator.clipboard.writeText(link);
    alert('Link copiado para a área de transferência!');
  };

  return (
    <div className="pb-20 space-y-6 animate-fade-in">
      <div className="flex items-center gap-4">
        <h2 className="text-xl font-bold text-slate-800">Membros da Família</h2>
      </div>

      <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
        <h3 className="text-sm font-bold text-slate-500 uppercase mb-4">Titular</h3>
        <div className="flex items-center gap-4">
           <img src={user?.avatar} alt={user?.name} className="w-12 h-12 rounded-full border-2 border-emerald-500 p-0.5" />
           <div>
             <p className="font-bold text-slate-800">{user?.name}</p>
             <p className="text-xs text-slate-500">{user?.email}</p>
             <span className="text-[10px] bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-bold">Admin</span>
           </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
        <h3 className="text-sm font-bold text-slate-500 uppercase mb-4">Parceiro(a)</h3>
        {partner ? (
          <div className="flex items-center gap-4">
            <img src={partner.avatar} alt={partner.name} className="w-12 h-12 rounded-full border-2 border-purple-500 p-0.5" />
            <div>
              <p className="font-bold text-slate-800">{partner.name}</p>
              <p className="text-xs text-slate-500">{partner.email}</p>
              <span className="text-[10px] bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full font-bold">Membro</span>
            </div>
          </div>
        ) : (
          <div className="text-center py-6">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-3 text-slate-400">
               <Icon name="person_add" size={32} />
            </div>
            <p className="text-slate-600 font-medium mb-4">Nenhum parceiro vinculado.</p>
            <Button onClick={handleInvite} fullWidth icon={<Icon name="link" />}>
               Copiar Link de Convite
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

// --- ACCOUNTS LIST ---
export const AccountsListView: React.FC = () => {
    const { accounts } = useApp();
    return (
        <div className="pb-20 space-y-6 animate-fade-in">
             <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-slate-800">Contas Bancárias</h2>
                <Link to="/add-account" className="text-primary-600 font-bold text-sm">+ Nova</Link>
             </div>
             <div className="space-y-3">
                {accounts.map(acc => {
                    const bankInfo = BANK_PROVIDERS.find(b => b.id === acc.bankProvider);
                    return (
                    <Link to={`/edit-account/${acc.id}`} key={acc.id} className="bg-white p-4 rounded-2xl flex justify-between items-center shadow-sm border border-slate-50">
                        <div className="flex items-center gap-3">
                        {bankInfo ? (
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg text-white ${bankInfo.color.split(' ')[0]}`}>
                            {bankInfo.letter}
                            </div>
                        ) : (
                            <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                            <Icon name="account_balance" />
                            </div>
                        )}
                        <div>
                            <p className="font-semibold text-slate-800">{acc.name}</p>
                            <p className="text-xs text-slate-500 capitalize">{acc.type.toLowerCase()}</p>
                        </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-700">R$ {acc.balance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                            <Icon name="edit" size={18} className="text-slate-300" />
                        </div>
                    </Link>
                    );
                })}
             </div>
        </div>
    );
};

// --- CARDS LIST ---
export const CardsListView: React.FC = () => {
    const { creditCards } = useApp();
    return (
        <div className="pb-20 space-y-6 animate-fade-in">
             <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-slate-800">Cartões de Crédito</h2>
                <Link to="/add-card" className="text-primary-600 font-bold text-sm">+ Novo</Link>
             </div>
             <div className="space-y-3">
                {creditCards.map(card => {
                    const percentage = Math.min((card.currentInvoice / card.limit) * 100, 100);
                    return (
                    <Link to={`/edit-card/${card.id}`} key={card.id} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-50 block">
                        <div className="flex justify-between items-start mb-2">
                            <div className="flex items-center gap-3">
                                <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${card.color} flex items-center justify-center text-white`}>
                                    <Icon name="credit_card" size={20} />
                                </div>
                                <div>
                                    <p className="font-semibold text-slate-800">{card.name}</p>
                                    <p className="text-xs text-slate-500">Fecha dia {card.closingDay}</p>
                                </div>
                            </div>
                            <div className="text-right">
                                <span className="block font-bold text-slate-800">R$ {card.currentInvoice.toLocaleString('pt-BR')}</span>
                                <span className="text-[10px] text-slate-400">Fatura Atual</span>
                            </div>
                        </div>
                        <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mt-2">
                           <div className={`h-full rounded-full ${percentage > 90 ? 'bg-red-500' : 'bg-primary-500'}`} style={{ width: `${percentage}%` }}></div>
                        </div>
                    </Link>
                    );
                })}
             </div>
        </div>
    );
};

// --- CATEGORIES LIST ---
export const CategoriesView: React.FC = () => {
    const { categories, addCategory, updateCategory, user } = useApp();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingCategory, setEditingCategory] = useState<Category | null>(null);

    // Form State
    const [name, setName] = useState('');
    const [type, setType] = useState<'INCOME' | 'EXPENSE'>('EXPENSE');
    const [icon, setIcon] = useState(AVAILABLE_ICONS[0]);
    const [color, setColor] = useState(AVAILABLE_COLORS[0].class);
    const [budgetLimit, setBudgetLimit] = useState('');

    const openCreateModal = () => {
        setEditingCategory(null);
        setName('');
        setType('EXPENSE');
        setIcon(AVAILABLE_ICONS[0]);
        setColor(AVAILABLE_COLORS[0].class);
        setBudgetLimit('');
        setIsModalOpen(true);
    };

    const openEditModal = (cat: Category) => {
        setEditingCategory(cat);
        setName(cat.name);
        setType(cat.type);
        setIcon(cat.icon);
        setColor(cat.color);
        setBudgetLimit(cat.budgetLimit ? cat.budgetLimit.toString() : '');
        setIsModalOpen(true);
    };

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();
        if (!name) return;

        const catData = {
            name,
            type,
            icon,
            color,
            budgetLimit: budgetLimit ? parseFloat(budgetLimit) : undefined
        };

        if (editingCategory) {
            updateCategory({ ...editingCategory, ...catData });
        } else {
            addCategory(catData);
        }
        setIsModalOpen(false);
    };

    // Assuming the current user logged in is the Admin (User 1)
    // In a real app with roles, we would check user.role === 'admin'
    const isAdmin = true; 

    return (
        <div className="pb-20 space-y-6 animate-fade-in">
             <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-slate-800">Categorias</h2>
                <button onClick={openCreateModal} className="text-primary-600 font-bold text-sm">+ Nova</button>
             </div>
             
             {/* Expenses */}
             <div className="grid grid-cols-1 gap-3">
                 <div className="col-span-1">
                    <h3 className="text-xs font-bold text-slate-500 uppercase mb-2">Despesas & Orçamentos</h3>
                 </div>
                 {categories.filter(c => c.type === 'EXPENSE').map(cat => (
                     <div key={cat.id} onClick={() => openEditModal(cat)} className="bg-white p-3 rounded-2xl flex justify-between items-center border border-slate-50 cursor-pointer active:scale-98 transition-transform">
                         <div className="flex items-center gap-3">
                             <div className={`w-10 h-10 rounded-full flex items-center justify-center ${cat.color.replace('text-', 'bg-').split(' ')[0]} bg-opacity-20 ${cat.color.split(' ')[1]}`}>
                                 <Icon name={cat.icon} />
                             </div>
                             <div>
                                <span className="block font-medium text-slate-700 text-sm">{cat.name}</span>
                                {cat.budgetLimit ? (
                                    <span className="text-[10px] text-slate-400">Limite: R$ {cat.budgetLimit.toLocaleString('pt-BR')}</span>
                                ) : (
                                    <span className="text-[10px] text-slate-300">Sem limite definido</span>
                                )}
                             </div>
                         </div>
                         <Icon name="edit" size={16} className="text-slate-300" />
                     </div>
                 ))}

                 {/* Income */}
                 <div className="col-span-1 mt-4">
                    <h3 className="text-xs font-bold text-slate-500 uppercase mb-2">Receitas</h3>
                 </div>
                 {categories.filter(c => c.type === 'INCOME').map(cat => (
                     <div key={cat.id} onClick={() => openEditModal(cat)} className="bg-white p-3 rounded-2xl flex justify-between items-center border border-slate-50 cursor-pointer active:scale-98 transition-transform">
                         <div className="flex items-center gap-3">
                             <div className={`w-10 h-10 rounded-full flex items-center justify-center ${cat.color.replace('text-', 'bg-').split(' ')[0]} bg-opacity-20 ${cat.color.split(' ')[1]}`}>
                                 <Icon name={cat.icon} />
                             </div>
                             <span className="font-medium text-slate-700 text-sm">{cat.name}</span>
                         </div>
                         <Icon name="edit" size={16} className="text-slate-300" />
                     </div>
                 ))}
             </div>

             <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingCategory ? 'Editar Categoria' : 'Nova Categoria'}>
                 <form onSubmit={handleSave} className="space-y-4">
                    {/* Type Selector */}
                    <div className="bg-slate-100 p-1 rounded-xl flex mb-4">
                        <button type="button" onClick={() => setType('EXPENSE')} className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${type === 'EXPENSE' ? 'bg-white shadow-sm text-red-600' : 'text-slate-500'}`}>Despesa</button>
                        <button type="button" onClick={() => setType('INCOME')} className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${type === 'INCOME' ? 'bg-white shadow-sm text-emerald-600' : 'text-slate-500'}`}>Receita</button>
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Nome</label>
                        <input value={name} onChange={e => setName(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-800" placeholder="Ex: Mercado" required />
                    </div>

                    {/* Budget Limit - Only for Expenses & Admin */}
                    {type === 'EXPENSE' && (
                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Limite Mensal (Orçamento)</label>
                            <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">R$</span>
                                <input 
                                    type="number" step="0.01" 
                                    value={budgetLimit} 
                                    onChange={e => setBudgetLimit(e.target.value)} 
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 pl-10 text-slate-800" 
                                    placeholder="0,00 (Opcional)"
                                    disabled={!isAdmin}
                                />
                            </div>
                            {!isAdmin && <p className="text-[10px] text-red-400 mt-1">Apenas administradores podem alterar limites.</p>}
                        </div>
                    )}

                    {/* Icon Picker */}
                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Ícone</label>
                        <div className="grid grid-cols-6 gap-2 bg-slate-50 p-2 rounded-xl border border-slate-200 h-32 overflow-y-auto">
                            {AVAILABLE_ICONS.map(i => (
                                <button 
                                    key={i} 
                                    type="button" 
                                    onClick={() => setIcon(i)}
                                    className={`aspect-square rounded-lg flex items-center justify-center transition-all ${icon === i ? 'bg-slate-800 text-white' : 'hover:bg-slate-200 text-slate-500'}`}
                                >
                                    <Icon name={i} size={20} />
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Color Picker */}
                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Cor</label>
                        <div className="flex flex-wrap gap-2">
                            {AVAILABLE_COLORS.map(c => (
                                <button
                                    key={c.name}
                                    type="button"
                                    onClick={() => setColor(c.class)}
                                    className={`w-8 h-8 rounded-full border-2 transition-transform ${color === c.class ? 'border-slate-800 scale-110' : 'border-transparent hover:scale-105'}`}
                                >
                                    <div className={`w-full h-full rounded-full ${c.class.replace('text-', 'bg-').split(' ')[0]} ${c.class.split(' ')[1]}`}></div>
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="pt-4">
                        <Button type="submit" fullWidth>{editingCategory ? 'Salvar Alterações' : 'Criar Categoria'}</Button>
                    </div>
                 </form>
             </Modal>
        </div>
    );
};

// --- PLACEHOLDER VIEWS FOR FUTURE FEATURES ---

export const BudgetsView: React.FC = () => (
    <div className="flex flex-col items-center justify-center h-[60vh] text-center p-6 animate-fade-in">
        <div className="w-24 h-24 bg-indigo-50 rounded-full flex items-center justify-center text-indigo-400 mb-6">
            <Icon name="account_balance_wallet" size={48} />
        </div>
        <h2 className="text-2xl font-bold text-slate-800 mb-2">Orçamentos Detalhados</h2>
        <p className="text-slate-500 mb-6">Esta visão geral está sendo movida para a Dashboard principal para facilitar o acompanhamento diário.</p>
        <Link to="/" className="text-primary-600 font-bold text-sm">Ir para Dashboard</Link>
    </div>
);

export const ReportsView: React.FC = () => (
    <div className="flex flex-col items-center justify-center h-[60vh] text-center p-6 animate-fade-in">
        <div className="w-24 h-24 bg-orange-50 rounded-full flex items-center justify-center text-orange-400 mb-6">
            <Icon name="bar_chart" size={48} />
        </div>
        <h2 className="text-2xl font-bold text-slate-800 mb-2">Relatórios Avançados</h2>
        <p className="text-slate-500 mb-6">Analise sua evolução patrimonial, fluxo de caixa e hábitos de consumo com gráficos detalhados.</p>
        <span className="bg-slate-100 text-slate-600 px-4 py-1 rounded-full text-xs font-bold uppercase">Em Breve</span>
    </div>
);

export const SettingsView: React.FC = () => {
    const { logout } = useApp();
    return (
        <div className="pb-20 space-y-6 animate-fade-in">
            <h2 className="text-xl font-bold text-slate-800">Configurações</h2>
            
            <div className="bg-white rounded-3xl overflow-hidden border border-slate-100">
                <div className="p-4 border-b border-slate-50 flex justify-between items-center opacity-60">
                    <div className="flex items-center gap-3">
                        <Icon name="dark_mode" className="text-slate-400" />
                        <span className="text-slate-700 font-medium">Modo Escuro</span>
                    </div>
                    <span className="text-xs text-slate-400">Em breve</span>
                </div>
                <div className="p-4 border-b border-slate-50 flex justify-between items-center opacity-60">
                    <div className="flex items-center gap-3">
                        <Icon name="notifications" className="text-slate-400" />
                        <span className="text-slate-700 font-medium">Notificações</span>
                    </div>
                    <span className="text-xs text-slate-400">Em breve</span>
                </div>
                <div className="p-4 flex justify-between items-center opacity-60">
                    <div className="flex items-center gap-3">
                        <Icon name="lock" className="text-slate-400" />
                        <span className="text-slate-700 font-medium">Segurança (Biometria)</span>
                    </div>
                    <span className="text-xs text-slate-400">Em breve</span>
                </div>
            </div>

            <div className="bg-white rounded-3xl overflow-hidden border border-slate-100">
                 <button onClick={logout} className="w-full p-4 flex items-center gap-3 text-red-500 hover:bg-red-50 transition-colors text-left">
                     <Icon name="logout" />
                     <span className="font-medium">Sair da Conta</span>
                 </button>
            </div>
            
            <p className="text-center text-xs text-slate-400">Versão 1.1.4 (Beta)</p>
        </div>
    );
};