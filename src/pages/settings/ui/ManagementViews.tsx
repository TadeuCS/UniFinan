

import React, { useState, useMemo, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '@app/providers/AppProvider';
import { Icon, Button, Modal, Switch } from '@shared/ui';
import { BANK_PROVIDERS } from '@shared/config';
import { Category, TransactionType, User, DashboardCardType, AppLanguage } from '@shared/types';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend } from 'recharts';
import { useTranslation } from 'react-i18next';

// Constants
const AVAILABLE_ICONS = ['restaurant', 'home', 'directions_car', 'attractions', 'payments', 'trending_up', 'shopping_bag', 'medical_services', 'school', 'pets', 'fitness_center', 'work', 'savings', 'flight', 'build', 'child_care', 'local_bar', 'movie', 'sports_esports', 'wifi', 'local_grocery_store', 'coffee', 'local_laundry_service', 'redeem'];

const AVAILABLE_COLORS = [
  { name: 'Laranja', class: 'bg-orange-100 text-orange-600' },
  { name: 'Azul', class: 'bg-blue-100 text-blue-600' },
  { name: 'Verde', class: 'bg-emerald-100 text-emerald-600' },
  { name: 'Roxo', class: 'bg-purple-100 text-purple-600' },
  { name: 'Rosa', class: 'bg-pink-100 text-pink-600' },
  { name: 'Cinza', class: 'bg-zinc-100 text-zinc-600' },
  { name: 'Ciano', class: 'bg-cyan-100 text-cyan-600' },
  { name: 'Vermelho', class: 'bg-red-100 text-red-600' },
  { name: 'Amarelo', class: 'bg-yellow-100 text-yellow-600' },
  { name: 'Indigo', class: 'bg-indigo-100 text-indigo-600' },
];

const PageHeader: React.FC<{ title: string; action?: React.ReactNode; backToHome?: boolean }> = ({ title, action, backToHome = false }) => {
    const navigate = useNavigate();
    const handleBack = () => {
        if (backToHome) {
            navigate('/');
        } else {
            navigate(-1);
        }
    };

    return (
        <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
                <button onClick={handleBack} className="p-2 -ml-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 transition-colors">
                    <Icon name="arrow_back" size={24} />
                </button>
                <h2 className="text-xl font-bold text-slate-800 dark:text-white">{title}</h2>
            </div>
            {action}
        </div>
    );
};

export const MembersView: React.FC = () => {
    const { user, familyMembers, addMember, updateMember, removeMember, refreshMemberInvite, generateMemberAccessCode } = useApp();
    const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
    const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
    
    // New Member Form State
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [isAdmin, setIsAdmin] = useState(false);

    // Selected Member for Details/Invite Refresh
    const [selectedMember, setSelectedMember] = useState<User | null>(null);

    const isAdminUser = user?.role === 'ADMIN';

    // Timer for invite countdown
    const [timeLeft, setTimeLeft] = useState<string>('');

    useEffect(() => {
        let interval: any;
        if (isDetailsModalOpen && selectedMember?.inviteExpiresAt) {
            interval = setInterval(() => {
                const now = new Date().getTime();
                const expire = new Date(selectedMember.inviteExpiresAt!).getTime();
                const dist = expire - now;

                if (dist < 0) {
                    setTimeLeft("EXPIRADO");
                } else {
                    const minutes = Math.floor((dist % (1000 * 60 * 60)) / (1000 * 60));
                    const seconds = Math.floor((dist % (1000 * 60)) / 1000);
                    setTimeLeft(`${minutes}:${seconds < 10 ? '0' : ''}${seconds}`);
                }
            }, 1000);
        }
        return () => clearInterval(interval);
    }, [isDetailsModalOpen, selectedMember]);

    const handleAddMember = (e: React.FormEvent) => {
        e.preventDefault();
        addMember({
            name,
            email,
            role: isAdmin ? 'ADMIN' : 'MEMBER',
            permissions: {
                canManageTransactions: true,
                canViewReports: true
            }
        });
        setIsInviteModalOpen(false);
        resetForm();
    };

    const handleMemberClick = (member: User) => {
        if (!isAdminUser) return;
        if (member.id === user?.id) return;
        
        setSelectedMember(member);
        setIsDetailsModalOpen(true);
    };

    const handleShareWhatsapp = () => {
        if (!selectedMember?.inviteToken) return;
        
        const baseUrl = window.location.origin + window.location.pathname;
        const inviteUrl = `${baseUrl}#/login?invite=${selectedMember.inviteToken}`;
        
        const message = `Olá ${selectedMember.name}, aqui está seu link de acesso ao UniFinan: ${inviteUrl} \n\n(Válido por 5 minutos)`;
        window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank');
    };

    const handleRegenerateLink = () => {
        if (selectedMember) {
            refreshMemberInvite(selectedMember.id);
            setIsDetailsModalOpen(false); 
        }
    };

    const handleGenerateCode = () => {
        if (selectedMember) {
            generateMemberAccessCode(selectedMember.id);
            setIsDetailsModalOpen(false);
        }
    };

    const handleRemove = (id: string, e: React.MouseEvent | React.TouchEvent) => {
        e.preventDefault();
        e.stopPropagation();
        // Removed e.nativeEvent.stopImmediatePropagation() as it can interfere with React event bubbling in some cases
        
        if (window.confirm('Tem certeza que deseja remover este membro da família?')) {
            removeMember(id);
        }
    };

    const resetForm = () => {
        setName('');
        setEmail('');
        setIsAdmin(false);
    };

    return (
        <div className="pb-20 space-y-6 animate-fade-in">
             <PageHeader 
                title="Membros da Família" 
                action={isAdminUser ? (
                    <button onClick={() => setIsInviteModalOpen(true)} className="text-primary-600 font-bold text-sm hover:bg-primary-50 px-3 py-1.5 rounded-lg transition-colors">
                        + Convidar
                    </button>
                ) : null}
             />
             
             {!isAdminUser && (
                 <div className="bg-yellow-50 p-4 rounded-xl border border-yellow-100 text-yellow-800 text-xs mb-4 flex items-start gap-2">
                     <Icon name="lock" size={16} className="mt-0.5" />
                     <span>Você é um membro visualizador. Apenas Administradores podem gerenciar permissões e cadastros.</span>
                 </div>
             )}

             <div className="space-y-3">
                 {familyMembers.map(member => {
                     const isSelf = member.id === user?.id;
                     const isPending = member.status === 'PENDING';

                     return (
                        <div 
                            key={member.id} 
                            onClick={() => (isPending && isAdminUser) ? handleMemberClick(member) : null}
                            className={`bg-white dark:bg-slate-800 p-5 rounded-3xl border border-slate-100 dark:border-slate-700 shadow-sm dark:shadow-black/20 relative overflow-hidden transition-transform ${isPending && isAdminUser ? 'active:scale-98 cursor-pointer ring-2 ring-transparent hover:ring-indigo-100' : ''}`}
                        >
                             <div className="flex justify-between items-start">
                                 <div className="flex gap-3">
                                     <div className="relative">
                                         <img src={member.avatar} alt={member.name} className={`w-12 h-12 rounded-full border-2 ${isPending ? 'border-amber-400 opacity-80' : 'border-slate-100'}`} />
                                         {isPending && (
                                            <div className="absolute -bottom-1 -right-1 bg-amber-400 text-white rounded-full p-0.5 border-2 border-white">
                                                <Icon name="hourglass_empty" size={12} />
                                            </div>
                                         )}
                                     </div>
                                     <div>
                                         <p className="font-bold text-slate-800 dark:text-white flex items-center gap-2">
                                             {member.name}
                                             {isSelf && <span className="text-[10px] bg-slate-100 dark:bg-slate-700 text-slate-800 px-2 py-0.5 rounded-full">Você</span>}
                                             {isPending && <span className="text-[10px] bg-amber-100 text-amber-600 px-2 py-0.5 rounded-full uppercase font-bold">Pendente</span>}
                                         </p>
                                         <p className="text-xs text-slate-800">{member.email}</p>
                                         <div className="flex gap-2 mt-2">
                                             <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${member.role === 'ADMIN' ? 'bg-purple-100 text-purple-600' : 'bg-slate-100 text-slate-800'}`}>
                                                 {member.role === 'ADMIN' ? 'Administrador' : 'Membro'}
                                             </span>
                                         </div>
                                     </div>
                                 </div>
                                 
                                 {isAdminUser && !isSelf && (
                                     <button 
                                        type="button" 
                                        onClick={(e) => handleRemove(member.id, e)} 
                                        onMouseDown={(e) => e.stopPropagation()}
                                        onTouchStart={(e) => e.stopPropagation()}
                                        className="p-2 text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full transition-colors relative z-20 cursor-pointer"
                                        title="Remover Membro"
                                     >
                                         <Icon name="delete" size={20} />
                                     </button>
                                 )}
                             </div>
                             
                             {isPending && isAdminUser && member.accessCode && (
                                 <div className="mt-3 bg-slate-100 dark:bg-slate-700 p-2 rounded-lg flex items-center justify-between">
                                     <div className="text-xs text-slate-800">Cód. Segurança:</div>
                                     <div className="font-mono font-bold text-lg text-slate-800 dark:text-white tracking-widest">{member.accessCode}</div>
                                 </div>
                             )}
                        </div>
                     );
                 })}
             </div>
             {/* Invite Modals */}
             <Modal isOpen={isInviteModalOpen} onClose={() => setIsInviteModalOpen(false)} title="Convidar Membro">
                 <form onSubmit={handleAddMember} className="space-y-4">
                     <div>
                        <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase mb-2">Nome</label>
                        <input value={name} onChange={e => setName(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-xl p-3 text-slate-900 dark:text-white" required />
                     </div>
                     <div>
                        <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase mb-2">Email</label>
                        <input type="email" value={email} onChange={e => setEmail(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-xl p-3 text-slate-900 dark:text-white" required />
                     </div>
                     <div className="space-y-3 pt-2">
                         <div className={`flex items-center justify-between p-3 rounded-xl transition-colors ${isAdmin ? 'bg-emerald-50 dark:bg-emerald-900/20' : 'bg-slate-50 dark:bg-slate-800'}`}>
                             <div className="flex items-center gap-3">
                                 <div className={`w-8 h-8 rounded-full flex items-center justify-center ${isAdmin ? 'bg-emerald-500 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-400'}`}>
                                     <Icon name="admin_panel_settings" size={16} />
                                 </div>
                                 <div>
                                     <p className={`text-sm font-bold ${isAdmin ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-800 dark:text-slate-200'}`}>
                                         {isAdmin ? 'Administrador' : 'Membro'}
                                     </p>
                                 </div>
                             </div>
                             <Switch checked={isAdmin} onChange={setIsAdmin} activeColor="emerald" />
                         </div>
                     </div>
                     <Button type="submit" fullWidth className="mt-4">Salvar e Gerar Link</Button>
                 </form>
             </Modal>
             <Modal isOpen={isDetailsModalOpen} onClose={() => setIsDetailsModalOpen(false)} title="Acesso do Membro">
                 <div className="space-y-6 text-center">
                     <h3 className="text-lg font-bold text-slate-800 dark:text-white">{selectedMember?.name}</h3>
                     <Button onClick={handleShareWhatsapp} fullWidth icon={<Icon name="share" />} className="bg-green-600 hover:bg-green-700 dark:bg-green-700 dark:hover:bg-green-800 text-white">Enviar no WhatsApp</Button>
                     <Button onClick={handleRegenerateLink} variant="secondary" fullWidth icon={<Icon name="refresh" />}>Gerar Novo Link</Button>
                     <Button onClick={handleGenerateCode} className="bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white" fullWidth icon={<Icon name="lock" />}>Gerar Código de 6 Dígitos</Button>
                 </div>
             </Modal>
        </div>
    );
};

export const AccountsListView: React.FC = () => {
    const { accounts } = useApp();
    return (
        <div className="pb-20 space-y-4 animate-fade-in">
             <PageHeader title="Minhas Contas" action={<Link to="/add-account" className="text-primary-600 font-bold text-sm">+ Nova Conta</Link>} />
             <div className="grid gap-3">
                 {accounts.map(acc => {
                     const bank = BANK_PROVIDERS.find(b => b.id === acc.bankProvider);
                     return (
                     <Link key={acc.id} to={`/edit-account/${acc.id}`} className="bg-white dark:bg-slate-800 p-4 rounded-2xl flex justify-between items-center shadow-sm dark:shadow-black/20 border border-slate-50 dark:border-slate-700 active:scale-98 transition-transform">
                         <div className="flex items-center gap-3">
                             <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold ${bank?.color || 'bg-slate-400'}`}>
                                 {bank ? bank.letter : <Icon name={acc.type === 'CASH' ? 'wallet' : 'account_balance'} size={20} />}
                             </div>
                             <div>
                                 <p className="font-bold text-slate-800 dark:text-white">{acc.name}</p>
                                 <p className="text-xs text-slate-800">{acc.type === 'CHECKING' ? 'Conta Corrente' : acc.type === 'INVESTMENT' ? 'Investimento' : acc.type === 'SAVINGS' ? 'Poupança' : 'Dinheiro'}</p>
                             </div>
                         </div>
                         <span className="font-bold text-slate-700 dark:text-white">R$ {acc.balance.toLocaleString('pt-BR')}</span>
                     </Link>
                 )})}
             </div>
        </div>
    );
};

export const CardsListView: React.FC = () => {
    const { creditCards } = useApp();
    return (
        <div className="pb-20 space-y-4 animate-fade-in">
             <PageHeader title="Cartões de Crédito" action={<Link to="/add-card" className="text-primary-600 font-bold text-sm">+ Novo Cartão</Link>} />
             <div className="grid gap-3">
                 {creditCards.map(card => (
                     <Link key={card.id} to={`/edit-card/${card.id}`} className={`bg-gradient-to-br ${card.color} dark:brightness-75 p-5 rounded-2xl text-white shadow-lg dark:shadow-black/50 active:scale-98 transition-transform`}>
                         <div className="flex justify-between items-start mb-6">
                             <Icon name="credit_card" />
                             <span className="text-xs font-mono opacity-80 uppercase">{card.name}</span>
                         </div>
                         <div>
                             <p className="text-xs opacity-80">Fatura Atual</p>
                             <p className="font-bold text-2xl">R$ {card.currentInvoice.toLocaleString('pt-BR')}</p>
                         </div>
                     </Link>
                 ))}
             </div>
        </div>
    );
};

export const CategoriesView: React.FC = () => {
    const { categories, addCategory, updateCategory } = useApp();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingCategory, setEditingCategory] = useState<Category | null>(null);
    const [name, setName] = useState('');
    const [icon, setIcon] = useState(AVAILABLE_ICONS[0]);
    const [color, setColor] = useState(AVAILABLE_COLORS[0].class);
    const [type, setType] = useState<'EXPENSE' | 'INCOME'>('EXPENSE');

    const handleEdit = (cat: Category) => {
        setEditingCategory(cat);
        setName(cat.name);
        setIcon(cat.icon);
        setColor(cat.color);
        setType(cat.type);
        setIsModalOpen(true);
    };

    const handleAdd = () => {
        setEditingCategory(null);
        setName('');
        setIcon(AVAILABLE_ICONS[0]);
        setColor(AVAILABLE_COLORS[0].class);
        setType('EXPENSE');
        setIsModalOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingCategory) {
            updateCategory({ ...editingCategory, name, icon, color, type });
        } else {
            addCategory({ name, icon, color, type });
        }
        setIsModalOpen(false);
    };

    return (
        <div className="pb-20 space-y-6 animate-fade-in">
             <PageHeader title="Categorias" action={<button onClick={handleAdd} className="text-primary-600 font-bold text-sm">+ Nova</button>} />
             {['EXPENSE', 'INCOME'].map((groupType) => (
                 <div key={groupType}>
                     <h3 className="text-xs font-bold text-slate-800 uppercase mb-2 px-2">{groupType === 'EXPENSE' ? 'Despesas' : 'Receitas'}</h3>
                     <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700 overflow-hidden shadow-sm dark:shadow-black/20">
                         {categories.filter(c => c.type === groupType).map((cat, idx, arr) => (
                             <div key={cat.id} onClick={() => handleEdit(cat)} className={`p-4 flex items-center gap-3 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer ${idx < arr.length - 1 ? 'border-b border-slate-50 dark:border-slate-700' : ''}`}>
                                 <div className={`w-10 h-10 rounded-full flex items-center justify-center ${cat.color}`}><Icon name={cat.icon} size={20} /></div>
                                 <span className="flex-1 font-medium text-slate-700 dark:text-white">{cat.name}</span>
                                 <Icon name="chevron_right" className="text-slate-300" size={20} />
                             </div>
                         ))}
                     </div>
                 </div>
             ))}
             <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingCategory ? 'Editar Categoria' : 'Nova Categoria'}>
                 <form onSubmit={handleSubmit} className="space-y-4">
                     <div><label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase mb-2">Nome</label><input value={name} onChange={e => setName(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-xl p-3 text-slate-900 dark:text-white" required /></div>
                     <Button type="submit" fullWidth className="mt-4">Salvar</Button>
                 </form>
             </Modal>
        </div>
    );
};

export const BudgetsView: React.FC = () => {
    const { categories, updateCategory } = useApp();
    const [editingId, setEditingId] = useState<string | null>(null);
    const [tempLimit, setTempLimit] = useState('');
    const handleEdit = (cat: Category) => { setEditingId(cat.id); setTempLimit(cat.budgetLimit?.toString() || ''); };
    const handleSave = (cat: Category) => { updateCategory({ ...cat, budgetLimit: parseFloat(tempLimit) || 0 }); setEditingId(null); };

    return (
        <div className="pb-20 space-y-4 animate-fade-in">
             <PageHeader title="Orçamentos Mensais" />
             <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700 overflow-hidden shadow-sm dark:shadow-black/20">
                 {categories.filter(c => c.type === 'EXPENSE').map((cat, idx, arr) => (
                     <div key={cat.id} className={`p-4 flex items-center justify-between gap-3 ${idx < arr.length - 1 ? 'border-b border-slate-50 dark:border-slate-700' : ''}`}>
                         <div className="flex items-center gap-3 flex-1">
                             <div className={`w-10 h-10 rounded-full flex items-center justify-center ${cat.color}`}><Icon name={cat.icon} size={20} /></div>
                             <div>
                                 <p className="font-bold text-slate-700 dark:text-white">{cat.name}</p>
                                 <p className="text-xs text-slate-400">Meta atual: R$ {(cat.budgetLimit || 0).toLocaleString('pt-BR')}</p>
                             </div>
                         </div>
                         {editingId === cat.id ? (
                             <div className="flex items-center gap-2">
                                 <input type="number" value={tempLimit} onChange={e => setTempLimit(e.target.value)} className="w-20 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg p-2 text-sm text-right text-slate-900 dark:text-white" autoFocus />
                                 <button onClick={() => handleSave(cat)} className="p-2 bg-emerald-100 text-emerald-600 rounded-lg"><Icon name="check" size={18} /></button>
                             </div>
                         ) : (
                             <button onClick={() => handleEdit(cat)} className="p-2 text-slate-400 hover:text-primary-600 hover:bg-slate-50 rounded-lg transition-colors"><Icon name="edit" size={18} /></button>
                         )}
                     </div>
                 ))}
             </div>
        </div>
    );
};

export const ReportsView: React.FC = () => {
    const { transactions, categories } = useApp();
    const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
    const [filterType, setFilterType] = useState<'ALL' | 'EXPENSE' | 'INCOME'>('ALL');

    // Filter Data
    const monthlyData = useMemo(() => {
        return transactions.filter(t => {
            const d = new Date(t.date);
            const matchesMonth = d.getMonth() === selectedMonth && d.getFullYear() === selectedYear;
            const matchesType = filterType === 'ALL' || t.type === filterType;
            return matchesMonth && matchesType && t.status === 'COMPLETED'; 
        });
    }, [transactions, selectedMonth, selectedYear, filterType]);

    // Calculate Totals
    const totals = useMemo(() => {
        let income = 0;
        let expense = 0;
        monthlyData.forEach(t => {
            if (t.type === 'INCOME') income += t.amount;
            if (t.type === 'EXPENSE') expense += t.amount;
        });
        return { income, expense, balance: income - expense };
    }, [monthlyData]);

    // Data for Bar Chart (Daily Flow)
    const dailyChartData = useMemo(() => {
        const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
        const data = Array.from({ length: daysInMonth }, (_, i) => ({
            day: i + 1,
            income: 0,
            expense: 0
        }));

        monthlyData.forEach(t => {
            const day = new Date(t.date).getDate();
            if (data[day - 1]) {
                if (t.type === 'INCOME') data[day - 1].income += t.amount;
                if (t.type === 'EXPENSE') data[day - 1].expense += t.amount;
            }
        });
        return data;
    }, [monthlyData, selectedMonth, selectedYear]);

    // Data for Pie Chart (Categories)
    const categoryChartData = useMemo(() => {
        const catMap = new Map<string, number>();
        monthlyData.forEach(t => {
            if (t.type === 'EXPENSE') {
                const current = catMap.get(t.categoryId) || 0;
                catMap.set(t.categoryId, current + t.amount);
            }
        });

        const data = Array.from(catMap.entries()).map(([id, val]) => ({
            name: categories.find(c => c.id === id)?.name || 'Outros',
            value: val,
            color: categories.find(c => c.id === id)?.color || 'bg-slate-100'
        })).sort((a, b) => b.value - a.value);
        
        return data;
    }, [monthlyData, categories]);

    const COLORS = ['#10b981', '#f59e0b', '#6366f1', '#ec4899', '#3b82f6', '#ef4444', '#8b5cf6'];

    return (
        <div className="pb-20 space-y-6 animate-fade-in">
             <PageHeader title="Relatórios Avançados" />

             {/* Filters */}
             <div className="flex gap-2 bg-white dark:bg-slate-800 p-2 rounded-2xl overflow-x-auto shadow-sm dark:shadow-black/20 border border-slate-100 dark:border-slate-700">
                 <select 
                    value={selectedMonth} 
                    onChange={e => setSelectedMonth(parseInt(e.target.value))} 
                    className="bg-slate-50 dark:bg-slate-700 border-none rounded-xl p-2 text-sm font-bold text-slate-700 dark:text-white"
                 >
                     {Array.from({ length: 12 }, (_, i) => (
                         <option key={i} value={i}>{new Date(2022, i, 1).toLocaleDateString('pt-BR', { month: 'long' })}</option>
                     ))}
                 </select>
                 <select 
                    value={selectedYear} 
                    onChange={e => setSelectedYear(parseInt(e.target.value))}
                    className="bg-slate-50 dark:bg-slate-700 border-none rounded-xl p-2 text-sm font-bold text-slate-700 dark:text-white"
                 >
                     {[2023, 2024, 2025].map(y => <option key={y} value={y}>{y}</option>)}
                 </select>
             </div>

             {/* Summary Cards */}
             <div className="grid grid-cols-3 gap-2">
                 <div className="bg-emerald-50 dark:bg-emerald-900/20 p-3 rounded-2xl border border-emerald-100 dark:border-emerald-800">
                     <p className="text-[10px] uppercase font-bold text-emerald-600 dark:text-emerald-400">Receitas</p>
                     <p className="font-bold text-emerald-700 dark:text-emerald-300 text-sm">R$ {totals.income.toLocaleString('pt-BR', { notation: 'compact' })}</p>
                 </div>
                 <div className="bg-red-50 dark:bg-red-900/20 p-3 rounded-2xl border border-red-100 dark:border-red-800">
                     <p className="text-[10px] uppercase font-bold text-red-600 dark:text-red-400">Despesas</p>
                     <p className="font-bold text-red-700 dark:text-red-300 text-sm">R$ {totals.expense.toLocaleString('pt-BR', { notation: 'compact' })}</p>
                 </div>
                 <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-2xl border border-blue-100 dark:border-blue-800">
                     <p className="text-[10px] uppercase font-bold text-blue-600 dark:text-blue-400">Saldo</p>
                     <p className="font-bold text-blue-700 dark:text-blue-300 text-sm">R$ {totals.balance.toLocaleString('pt-BR', { notation: 'compact' })}</p>
                 </div>
             </div>
             
             {/* Daily Chart */}
             <div className="bg-white dark:bg-slate-800 p-5 rounded-3xl border border-slate-100 dark:border-slate-700 shadow-sm dark:shadow-black/20">
                 <h3 className="font-bold text-slate-700 dark:text-white mb-4 text-sm">Fluxo Diário</h3>
                 <div className="h-48 w-full">
                     <ResponsiveContainer width="100%" height="100%">
                         <BarChart data={dailyChartData} margin={{ top: 0, right: 0, left: -25, bottom: 0 }}>
                             <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" strokeOpacity={0.5} />
                             <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8' }} interval={2} />
                             <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8' }} tickFormatter={(val) => `${(val/1000).toFixed(0)}k`} />
                             <Tooltip 
                                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                formatter={(val: number) => `R$ ${val.toLocaleString('pt-BR')}`}
                             />
                             <Bar dataKey="income" stackId="a" fill="#10b981" radius={[0, 0, 4, 4]} />
                             <Bar dataKey="expense" stackId="a" fill="#ef4444" radius={[4, 4, 0, 0]} />
                         </BarChart>
                     </ResponsiveContainer>
                 </div>
             </div>

             {/* Category Pie Chart */}
             {categoryChartData.length > 0 && (
                 <div className="bg-white dark:bg-slate-800 p-5 rounded-3xl border border-slate-100 dark:border-slate-700 shadow-sm dark:shadow-black/20">
                     <h3 className="font-bold text-slate-700 dark:text-white mb-4 text-sm">Despesas por Categoria</h3>
                     <div className="flex flex-row items-center">
                         <div className="h-40 w-1/2">
                             <ResponsiveContainer width="100%" height="100%">
                                 <PieChart>
                                     <Pie data={categoryChartData} innerRadius={40} outerRadius={60} paddingAngle={2} dataKey="value">
                                         {categoryChartData.map((entry, index) => (
                                             <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                         ))}
                                     </Pie>
                                 </PieChart>
                             </ResponsiveContainer>
                         </div>
                         <div className="w-1/2 space-y-2">
                             {categoryChartData.slice(0, 5).map((cat, idx) => (
                                 <div key={idx} className="flex justify-between items-center text-xs">
                                     <div className="flex items-center gap-1.5">
                                         <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }}></div>
                                         <span className="truncate max-w-[80px] text-slate-800 dark:text-slate-200">{cat.name}</span>
                                     </div>
                                     <span className="font-bold text-slate-700 dark:text-white">{Math.round((cat.value / totals.expense) * 100)}%</span>
                                 </div>
                             ))}
                         </div>
                     </div>
                 </div>
             )}
        </div>
    );
};

export const SettingsView: React.FC = () => {
    const { settings, resolvedTheme, toggleBalanceVisibility, setTheme, setLanguage, user, logout, updateDashboardLayout, toggleBiometrics, updateNotificationPreferences } = useApp();
    const navigate = useNavigate();
    const { t } = useTranslation();
    const [isLayoutModalOpen, setIsLayoutModalOpen] = useState(false);
    const [draggedItemIndex, setDraggedItemIndex] = useState<number | null>(null);

    // Names for the cards
    const CARD_NAMES: Record<DashboardCardType, string> = {
        BALANCE: t('common.balance'),
        ACCOUNTS: t('sidebar.accounts'),
        CREDIT_CARDS: t('sidebar.cards'),
        BUDGETS: t('sidebar.budgets'),
        EXPENSES_CHART: t('sidebar.extract'),
        GAMIFICATION: t('sidebar.gamification')
    };

    const currentLayout = settings.dashboardLayout || ['BALANCE', 'ACCOUNTS', 'CREDIT_CARDS', 'BUDGETS', 'EXPENSES_CHART', 'GAMIFICATION'];
    const notifySchedule = settings.notificationSchedule;

    const moveItem = (index: number, direction: 'UP' | 'DOWN') => {
        const newLayout = [...currentLayout];
        if (direction === 'UP' && index > 0) {
            [newLayout[index], newLayout[index - 1]] = [newLayout[index - 1], newLayout[index]];
        } else if (direction === 'DOWN' && index < newLayout.length - 1) {
            [newLayout[index], newLayout[index + 1]] = [newLayout[index + 1], newLayout[index]];
        }
        updateDashboardLayout(newLayout);
    };

    // Drag and Drop Handlers
    const handleDragStart = (index: number) => {
        setDraggedItemIndex(index);
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault(); // Necessary to allow dropping
    };

    const handleDrop = (dropIndex: number) => {
        if (draggedItemIndex === null) return;
        if (draggedItemIndex === dropIndex) return;

        const newLayout = [...currentLayout];
        const item = newLayout.splice(draggedItemIndex, 1)[0];
        newLayout.splice(dropIndex, 0, item);
        
        updateDashboardLayout(newLayout);
        setDraggedItemIndex(null);
    };

    return (
        <div className="pb-20 space-y-6 animate-fade-in">
             <PageHeader title={t('settings.title')} />
             
             {/* General Settings */}
             <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700 overflow-hidden shadow-sm dark:shadow-black/20">
                 <div className="p-4 border-b border-slate-50 dark:border-slate-700 flex justify-between items-center">
                     <div className="flex items-center gap-3">
                         <div className="w-8 h-8 bg-slate-100 dark:bg-slate-700 rounded-full flex items-center justify-center text-slate-800 dark:text-slate-200">
                             <Icon name={resolvedTheme === 'dark' ? 'dark_mode' : 'light_mode'} size={18} />
                         </div>
                         <span className="font-bold text-sm text-slate-700 dark:text-white">{t('settings.theme')}</span>
                     </div>
                     <div className={`flex items-center justify-between p-3 rounded-xl transition-colors ${resolvedTheme === 'dark' ? 'bg-emerald-50 dark:bg-emerald-900/20' : 'bg-slate-50 dark:bg-slate-800'}`}>
                         <div className="flex items-center gap-3">
                             <div className={`w-8 h-8 rounded-full flex items-center justify-center ${resolvedTheme === 'dark' ? 'bg-emerald-500 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-400'}`}>
                                 <Icon name={resolvedTheme === 'dark' ? 'dark_mode' : 'light_mode'} size={16} />
                             </div>
                             <div>
                                 <p className={`text-sm font-bold ${resolvedTheme === 'dark' ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-800 dark:text-slate-200'}`}>
                                     {resolvedTheme === 'dark' ? 'Escuro' : 'Claro'}
                                 </p>
                             </div>
                         </div>
                         <Switch checked={resolvedTheme === 'dark'} onChange={(checked) => setTheme(checked ? 'dark' : 'light')} activeColor="emerald" />
                     </div>
                 </div>

                 <div className="p-4 border-b border-slate-50 dark:border-slate-700 flex justify-between items-center">
                     <div className="flex items-center gap-3">
                         <div className="w-8 h-8 bg-slate-100 dark:bg-slate-700 rounded-full flex items-center justify-center text-slate-800 dark:text-slate-200">
                             <Icon name={settings.isBalanceHidden ? 'visibility_off' : 'visibility'} size={18} />
                         </div>
                         <span className="font-bold text-sm text-slate-700 dark:text-white">{t('settings.hideBalance')}</span>
                     </div>
                     <div className={`flex items-center justify-between p-3 rounded-xl transition-colors ${settings.isBalanceHidden ? 'bg-emerald-50 dark:bg-emerald-900/20' : 'bg-slate-50 dark:bg-slate-800'}`}>
                         <div className="flex items-center gap-3">
                             <div className={`w-8 h-8 rounded-full flex items-center justify-center ${settings.isBalanceHidden ? 'bg-emerald-500 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-400'}`}>
                                 <Icon name={settings.isBalanceHidden ? 'visibility_off' : 'visibility'} size={16} />
                             </div>
                             <div>
                                 <p className={`text-sm font-bold ${settings.isBalanceHidden ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-800 dark:text-slate-200'}`}>
                                     {settings.isBalanceHidden ? 'Oculto' : 'Visível'}
                                 </p>
                             </div>
                         </div>
                         <Switch checked={settings.isBalanceHidden} onChange={toggleBalanceVisibility} activeColor="emerald" />
                     </div>
                 </div>

                 {/* LANGUAGE SELECTOR */}
                 <div className="p-4 border-b border-slate-50 dark:border-slate-700">
                     <div className="flex items-center gap-3 mb-3">
                         <div className="w-8 h-8 bg-slate-100 dark:bg-slate-700 rounded-full flex items-center justify-center text-slate-800 dark:text-slate-200">
                             <Icon name="language" size={18} />
                         </div>
                         <span className="font-bold text-sm text-slate-700 dark:text-white">{t('settings.language')}</span>
                     </div>
                     <div className="flex gap-2">
                        {(['pt-BR', 'en-US', 'es-ES'] as const).map(lang => (
                            <button
                                key={lang}
                                onClick={() => setLanguage(lang)}
                                className={`flex-1 py-2 px-2 rounded-lg text-xs font-bold transition-all ${
                                    settings.language === lang 
                                    ? 'bg-slate-800 text-white dark:bg-white dark:text-slate-900 shadow-md' 
                                    : 'bg-slate-50 text-slate-800 dark:bg-slate-900 dark:text-slate-200'
                                }`}
                            >
                                {lang === 'pt-BR' ? 'Português' : lang === 'en-US' ? 'English' : 'Español'}
                            </button>
                        ))}
                     </div>
                 </div>
                 
                 {/* Layout Customization Trigger */}
                 <div onClick={() => setIsLayoutModalOpen(true)} className="p-4 flex justify-between items-center cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700">
                     <div className="flex items-center gap-3">
                         <div className="w-8 h-8 bg-slate-100 dark:bg-slate-700 rounded-full flex items-center justify-center text-slate-800 dark:text-slate-200">
                             <Icon name="dashboard_customize" size={18} />
                         </div>
                         <div>
                             <p className="font-bold text-sm text-slate-700 dark:text-white">{t('settings.customizeHome')}</p>
                             <p className="text-xs text-slate-400">Reorganize os cards da tela inicial</p>
                         </div>
                     </div>
                     <Icon name="chevron_right" className="text-slate-300" />
                 </div>
             </div>

             {/* NOTIFICATIONS SECTION */}
             <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700 overflow-hidden mt-6 shadow-sm dark:shadow-black/20">
                <div className="p-4 border-b border-slate-50 dark:border-slate-700">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">{t('settings.notifications')}</h3>
                </div>

                {/* Daily Reminder */}
                <div className="p-4 border-b border-slate-50 dark:border-slate-700">
                     <div className="flex justify-between items-start">
                         <div className="flex items-center gap-3">
                             <div className="w-8 h-8 bg-slate-100 dark:bg-slate-700 rounded-full flex items-center justify-center text-slate-800 dark:text-slate-200">
                                 <Icon name="edit_calendar" size={18} />
                             </div>
                             <div>
                                 <p className="font-bold text-sm text-slate-700 dark:text-white">Lembrete Diário</p>
                                 <p className="text-xs text-slate-400">Registrar gastos do dia</p>
                             </div>
                         </div>
                         <div className={`flex items-center justify-between p-3 rounded-xl transition-colors ${notifySchedule.dailyReminder ? 'bg-emerald-50 dark:bg-emerald-900/20' : 'bg-slate-50 dark:bg-slate-800'}`}>
                             <div className="flex items-center gap-3">
                                 <div className={`w-8 h-8 rounded-full flex items-center justify-center ${notifySchedule.dailyReminder ? 'bg-emerald-500 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-400'}`}>
                                     <Icon name="check" size={16} />
                                 </div>
                                 <div>
                                     <p className={`text-sm font-bold ${notifySchedule.dailyReminder ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-800 dark:text-slate-200'}`}>
                                         {notifySchedule.dailyReminder ? 'Ativado' : 'Desativado'}
                                     </p>
                                 </div>
                             </div>
                             <Switch checked={notifySchedule.dailyReminder} onChange={(checked) => updateNotificationPreferences({ dailyReminder: checked })} activeColor="emerald" />
                         </div>
                     </div>
                     {notifySchedule.dailyReminder && (
                        <div className="ml-11 flex items-center gap-2 animate-slide-down mt-3">
                            <span className="text-xs text-slate-800">Horário:</span>
                            <input 
                                type="time" 
                                value={notifySchedule.dailyTime}
                                onChange={(e) => updateNotificationPreferences({ dailyTime: e.target.value })}
                                className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-600 rounded-lg px-2 py-1 text-xs font-bold text-slate-700 dark:text-white"
                            />
                        </div>
                     )}
                </div>

                {/* Weekly Report */}
                <div className="p-4 border-b border-slate-50 dark:border-slate-700">
                     <div className="flex justify-between items-start">
                         <div className="flex items-center gap-3">
                             <div className="w-8 h-8 bg-slate-100 dark:bg-slate-700 rounded-full flex items-center justify-center text-slate-800 dark:text-slate-200">
                                 <Icon name="summarize" size={18} />
                             </div>
                             <div>
                                 <p className="font-bold text-sm text-slate-700 dark:text-white">Resumo Semanal</p>
                                 <p className="text-xs text-slate-400">Revisar orçamento e metas</p>
                             </div>
                         </div>
                         <div className={`flex items-center justify-between p-3 rounded-xl transition-colors ${notifySchedule.weeklyReport ? 'bg-emerald-50 dark:bg-emerald-900/20' : 'bg-slate-50 dark:bg-slate-800'}`}>
                             <div className="flex items-center gap-3">
                                 <div className={`w-8 h-8 rounded-full flex items-center justify-center ${notifySchedule.weeklyReport ? 'bg-emerald-500 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-400'}`}>
                                     <Icon name="check" size={16} />
                                 </div>
                                 <div>
                                     <p className={`text-sm font-bold ${notifySchedule.weeklyReport ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-800 dark:text-slate-200'}`}>
                                         {notifySchedule.weeklyReport ? 'Ativado' : 'Desativado'}
                                     </p>
                                 </div>
                             </div>
                             <Switch checked={notifySchedule.weeklyReport} onChange={(checked) => updateNotificationPreferences({ weeklyReport: checked })} activeColor="emerald" />
                         </div>
                     </div>
                     {notifySchedule.weeklyReport && (
                        <div className="ml-11 flex flex-wrap gap-2 animate-slide-down mt-3">
                             <div className="flex bg-slate-100 dark:bg-slate-900 rounded-lg p-0.5">
                                {(['DOM','SEG','TER','QUA','QUI','SEX','SAB'] as const).map(d => (
                                    <button 
                                        key={d} 
                                        onClick={() => updateNotificationPreferences({ weeklyDay: d })}
                                        className={`px-2 py-1 rounded-md text-[10px] font-bold transition-all ${notifySchedule.weeklyDay === d ? 'bg-white dark:bg-slate-700 shadow-sm text-primary-600' : 'text-slate-400'}`}
                                    >
                                        {d.charAt(0)}
                                    </button>
                                ))}
                             </div>
                             <input 
                                type="time" 
                                value={notifySchedule.weeklyTime}
                                onChange={(e) => updateNotificationPreferences({ weeklyTime: e.target.value })}
                                className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-600 rounded-lg px-2 py-1 text-xs font-bold text-slate-700 dark:text-white"
                            />
                        </div>
                     )}
                </div>

                {/* Due Date Alerts */}
                <div className="p-4 flex justify-between items-center">
                     <div className="flex items-center gap-3">
                         <div className="w-8 h-8 bg-slate-100 dark:bg-slate-700 rounded-full flex items-center justify-center text-slate-800 dark:text-slate-200">
                             <Icon name="event_busy" size={18} />
                         </div>
                         <div>
                             <p className="font-bold text-sm text-slate-700 dark:text-white">Alertas de Contas</p>
                             <p className="text-xs text-slate-400">Aviso de vencimento de fatura</p>
                         </div>
                     </div>
                     <div className={`flex items-center justify-between p-3 rounded-xl transition-colors ${notifySchedule.billAlerts ? 'bg-emerald-50 dark:bg-emerald-900/20' : 'bg-slate-50 dark:bg-slate-800'}`}>
                         <div className="flex items-center gap-3">
                             <div className={`w-8 h-8 rounded-full flex items-center justify-center ${notifySchedule.billAlerts ? 'bg-emerald-500 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-400'}`}>
                                 <Icon name="event_busy" size={16} />
                             </div>
                             <div>
                                 <p className={`text-sm font-bold ${notifySchedule.billAlerts ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-800 dark:text-slate-200'}`}>
                                     {notifySchedule.billAlerts ? 'Ativado' : 'Desativado'}
                                 </p>
                             </div>
                         </div>
                         <Switch checked={notifySchedule.billAlerts} onChange={(checked) => updateNotificationPreferences({ billAlerts: checked })} activeColor="emerald" />
                     </div>
                 </div>
             </div>

             {/* Security Section */}
             <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700 overflow-hidden mt-6 shadow-sm dark:shadow-black/20">
                 <div className="p-4 border-b border-slate-50 dark:border-slate-700">
                     <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">{t('settings.security')}</h3>
                 </div>
                 
                 <div className="p-4 flex justify-between items-center">
                     <div className="flex items-center gap-3">
                         <div className="w-8 h-8 bg-slate-100 dark:bg-slate-700 rounded-full flex items-center justify-center text-slate-800 dark:text-slate-200">
                             <Icon name="fingerprint" size={18} />
                         </div>
                         <div>
                             <p className="font-bold text-sm text-slate-700 dark:text-white">{t('settings.biometrics')}</p>
                             <p className="text-xs text-slate-400">Usar TouchID/FaceID para entrar</p>
                         </div>
                     </div>
                     <div className={`flex items-center justify-between p-3 rounded-xl transition-colors ${settings.security.biometricsEnabled ? 'bg-emerald-50 dark:bg-emerald-900/20' : 'bg-slate-50 dark:bg-slate-800'}`}>
                         <div className="flex items-center gap-3">
                             <div className={`w-8 h-8 rounded-full flex items-center justify-center ${settings.security.biometricsEnabled ? 'bg-emerald-500 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-400'}`}>
                                 <Icon name="fingerprint" size={16} />
                             </div>
                             <div>
                                 <p className={`text-sm font-bold ${settings.security.biometricsEnabled ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-800 dark:text-slate-200'}`}>
                                     {settings.security.biometricsEnabled ? 'Ativado' : 'Desativado'}
                                 </p>
                             </div>
                         </div>
                         <Switch checked={settings.security.biometricsEnabled} onChange={toggleBiometrics} activeColor="emerald" />
                     </div>
                 </div>
             </div>

             {/* Integrations Section */}
             <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700 overflow-hidden mt-6 shadow-sm dark:shadow-black/20">
                 <div className="p-4 border-b border-slate-50 dark:border-slate-700">
                     <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">{t('settings.integrations')}</h3>
                 </div>
                 
                 <div className="p-4 flex justify-between items-center">
                     <div className="flex items-center gap-3">
                         <div className="w-8 h-8 bg-slate-100 dark:bg-slate-700 rounded-full flex items-center justify-center text-slate-800 dark:text-slate-200">
                             <Icon name="account_balance" size={18} />
                         </div>
                         <div>
                             <p className="font-bold text-sm text-slate-700 dark:text-white">{t('settings.openFinance')}</p>
                             <p className="text-xs text-slate-400">Sincronizar bancos automaticamente</p>
                         </div>
                     </div>
                     <div className="flex items-center gap-2">
                         {settings.openFinance.enabled ? (
                             <span className="text-[10px] font-bold bg-emerald-100 text-emerald-700 px-2 py-1 rounded-full">{t('common.available')}</span>
                         ) : (
                             <button className="text-xs font-bold text-primary-600 hover:text-primary-700 dark:text-primary-400">{t('common.add')}</button>
                         )}
                     </div>
                 </div>

                 {/* Import Invoice PDF - Added */}
                 <div className="p-4 border-t border-slate-50 dark:border-slate-700 flex justify-between items-center cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors" onClick={() => navigate('/import-invoice')}>
                     <div className="flex items-center gap-3">
                         <div className="w-8 h-8 bg-slate-100 dark:bg-slate-700 rounded-full flex items-center justify-center text-slate-800 dark:text-slate-200">
                             <Icon name="upload_file" size={18} />
                         </div>
                         <div>
                             <p className="font-bold text-sm text-slate-700 dark:text-white">{t('settings.importPdf')}</p>
                             <p className="text-xs text-slate-400">Conciliação automática via IA</p>
                         </div>
                     </div>
                     <Icon name="chevron_right" className="text-slate-300" />
                 </div>
             </div>

             <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700 overflow-hidden mt-6 shadow-sm dark:shadow-black/20">
                 <button onClick={logout} className="w-full p-4 flex items-center gap-3 text-red-500 hover:bg-red-50 hover:text-red-600 transition-colors">
                     <div className="w-8 h-8 bg-red-50 rounded-full flex items-center justify-center">
                         <Icon name="logout" size={18} />
                     </div>
                     <span className="font-bold text-sm">{t('sidebar.logout')}</span>
                 </button>
             </div>
             
             <div className="text-center">
                 <p className="text-xs text-slate-400">UniFinan v1.2.0</p>
             </div>

             {/* Layout Modal */}
             <Modal isOpen={isLayoutModalOpen} onClose={() => setIsLayoutModalOpen(false)} title="Organizar Dashboard">
                 <div className="space-y-2">
                     <p className="text-xs text-slate-800 mb-4 px-1">
                        Arraste os itens para reordenar ou use as setas.
                     </p>
                     <div className="space-y-2">
                        {currentLayout.map((card, index) => (
                            <div 
                                key={card} 
                                draggable
                                onDragStart={() => handleDragStart(index)}
                                onDragOver={handleDragOver}
                                onDrop={() => handleDrop(index)}
                                className={`flex items-center justify-between p-3 bg-white dark:bg-slate-700 rounded-xl border border-slate-200 dark:border-slate-600 cursor-move transition-all ${
                                    draggedItemIndex === index ? 'opacity-50 border-dashed border-primary-500' : 'hover:border-primary-300 dark:hover:border-slate-500'
                                }`}
                            >
                                <div className="flex items-center gap-3">
                                    <Icon name="drag_indicator" className="text-slate-300 cursor-grab active:cursor-grabbing" size={20} />
                                    <span className="font-bold text-sm text-slate-700 dark:text-white">{CARD_NAMES[card]}</span>
                                </div>
                                <div className="flex gap-1">
                                    <button 
                                        onClick={() => moveItem(index, 'UP')} 
                                        disabled={index === 0}
                                        className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-600 disabled:opacity-30 text-slate-800 dark:text-slate-200 transition-colors"
                                    >
                                        <Icon name="keyboard_arrow_up" size={20} />
                                    </button>
                                    <button 
                                        onClick={() => moveItem(index, 'DOWN')} 
                                        disabled={index === currentLayout.length - 1}
                                        className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-600 disabled:opacity-30 text-slate-800 dark:text-slate-200 transition-colors"
                                    >
                                        <Icon name="keyboard_arrow_down" size={20} />
                                    </button>
                                </div>
                            </div>
                        ))}
                     </div>
                     <Button className="mt-4" fullWidth onClick={() => setIsLayoutModalOpen(false)}>{t('common.confirm')}</Button>
                 </div>
             </Modal>
        </div>
    );
};
