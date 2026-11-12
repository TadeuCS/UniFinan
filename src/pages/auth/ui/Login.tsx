
import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useApp } from '@app/providers/AppProvider';
import { Icon } from '@shared/ui';
import { User } from '@shared/types';
import { Button } from '@shared/ui';

// Helper for safe storage
const safeStorage = {
  getItem: (key: string) => {
    try {
      return localStorage.getItem(key);
    } catch (e) { return null; }
  },
  setItem: (key: string, value: string) => {
    try {
      localStorage.setItem(key, value);
    } catch (e) { }
  }
};

export const Login: React.FC = () => {
  const { login, isAuthLoading, familyMembers, activateMember, isDemoMode } = useApp();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  
  // Stages: 'LANDING' | 'CHOOSER' | 'CREATE_EMAIL' | 'CREATE_NAME' | 'INVITE_FLOW' | 'LOADING_AUTH'
  const [viewStage, setViewStage] = useState<'LANDING' | 'CHOOSER' | 'CREATE_EMAIL' | 'CREATE_NAME' | 'INVITE_FLOW' | 'LOADING_AUTH'>('LANDING');
  
  // Invite Flow State
  const [inviteToken, setInviteToken] = useState<string | null>(null);
  const [invitedUser, setInvitedUser] = useState<User | null>(null);
  const [inviteStatus, setInviteStatus] = useState<'VALID' | 'EXPIRED' | 'INVALID'>('INVALID');
  const [accessCodeInput, setAccessCodeInput] = useState('');
  
  // Local state for simulating "Use another account"
  const [savedAccounts, setSavedAccounts] = useState<User[]>([]);
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');

  // Load saved profiles & Check for Invites
  useEffect(() => {
    if (isDemoMode) {
        const stored = safeStorage.getItem('finance_saved_profiles');
        if (stored) {
          try {
            setSavedAccounts(JSON.parse(stored));
          } catch (e) { console.error('Error parsing profiles', e); }
        }
    }

    // Check for invite token
    const token = searchParams.get('invite');
    if (token) {
        setInviteToken(token);
        const member = familyMembers.find(m => m.inviteToken === token);
        
        if (member && member.status === 'PENDING') {
            setInvitedUser(member);
            setNewEmail(member.email); // Pre-fill email
            
            const now = new Date().getTime();
            const expires = new Date(member.inviteExpiresAt || '').getTime();
            
            if (now < expires) {
                setInviteStatus('VALID');
            } else {
                setInviteStatus('EXPIRED');
            }
            setViewStage('INVITE_FLOW');
        } else {
            setInviteStatus('INVALID');
        }
    }
  }, [searchParams, familyMembers, isDemoMode]);

  const handleLoginClick = () => {
    // If Real Mode, go directly to Email or OAuth (Skip Chooser unless we have multi-session support, which we don't)
    if (!isDemoMode) {
        setViewStage('CREATE_EMAIL'); // Reusing the email input UI for Magic Link / Real Login
        return;
    }

    if (savedAccounts.length > 0) {
      setViewStage('CHOOSER');
    } else {
      setViewStage('CREATE_EMAIL');
    }
  };

  // Triggered by "Entrar com Google"
  const handleGoogleLogin = () => {
      if (isAuthLoading) return;
      
      if (isDemoMode) {
          handleLoginClick(); // Go to fake flow
      } else {
          login('GOOGLE'); // Trigger real OAuth
      }
  };

  const executeDemoLogin = (user: User) => {
    setViewStage('LOADING_AUTH');
    setTimeout(() => {
        login('DEMO', user);
        // Persist session only (AppContext handles logic, but we ensure profile is saved)
        const existingIndex = savedAccounts.findIndex(u => u.id === user.id);
        let updatedAccounts = [...savedAccounts];
        if (existingIndex >= 0) {
            updatedAccounts[existingIndex] = user;
        } else {
            updatedAccounts.push(user);
        }
        setSavedAccounts(updatedAccounts);
        safeStorage.setItem('finance_saved_profiles', JSON.stringify(updatedAccounts));
        navigate('/');
    }, 1500); 
  };

  const handleInviteLogin = (e: React.FormEvent) => {
      e.preventDefault();
      if (!invitedUser) return;

      if (newEmail.toLowerCase() !== invitedUser.email.toLowerCase()) {
          alert(`Este convite pertence ao email ${invitedUser.email}. Por favor, faça login com a conta correta.`);
          return;
      }

      if (inviteStatus === 'EXPIRED') {
          if (accessCodeInput !== invitedUser.accessCode) {
              alert("Código de segurança incorreto.");
              return;
          }
      }

      activateMember(invitedUser.id);
      executeDemoLogin({ ...invitedUser, status: 'ACTIVE' });
  };

  const handleCreateNext = (e: React.FormEvent) => {
    e.preventDefault();
    
    // --- REAL MODE: Magic Link ---
    if (!isDemoMode && newEmail) {
        login('EMAIL', { email: newEmail });
        return;
    }

    // --- DEMO MODE: Mock User Creation ---
    if (viewStage === 'CREATE_EMAIL' && newEmail) {
      // Check if email already exists in saved profiles
      const existing = savedAccounts.find(u => u.email.toLowerCase() === newEmail.toLowerCase());
      if (existing) {
        executeDemoLogin(existing);
      } else {
        setViewStage('CREATE_NAME');
      }
    } else if (viewStage === 'CREATE_NAME' && newName) {
      const encodedName = encodeURIComponent(newName);
      const colors = ['0D8ABC', 'E91E63', '9C27B0', '673AB7', '3F51B5', '009688', '4CAF50', 'FF9800', 'FF5722', '795548'];
      const colorIndex = newName.length % colors.length;
      const bg = colors[colorIndex];
      
      const newUser: User = {
        id: `user_${Date.now()}`,
        name: newName,
        email: newEmail,
        avatar: `https://ui-avatars.com/api/?name=${encodedName}&background=${bg}&color=fff&size=128&bold=true`,
        points: 0,
        role: 'ADMIN',
        permissions: {
            canManageTransactions: true,
            canViewReports: true
        }
      };

      executeDemoLogin(newUser);
    }
  };

  const removeAccount = (e: React.MouseEvent, userId: string) => {
      e.stopPropagation();
      const updated = savedAccounts.filter(u => u.id !== userId);
      setSavedAccounts(updated);
      safeStorage.setItem('finance_saved_profiles', JSON.stringify(updated));
      if (updated.length === 0) setViewStage('LANDING');
  };

  // Google Logo SVG Component
  const GoogleLogo = () => (
    <svg className="w-10 h-10" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
    </svg>
  );

  return (
    <div className="bg-white dark:bg-slate-900 p-8 md:p-10 rounded-3xl shadow-xl dark:shadow-black/50 border border-slate-100 dark:border-slate-800 relative z-10 w-full animate-scale-in min-h-[500px] flex flex-col justify-center">
      
      {/* --- STATE: LOADING AUTH --- */}
      {(viewStage === 'LOADING_AUTH' || isAuthLoading) && (
        <div className="flex flex-col items-center justify-center text-center animate-fade-in flex-1">
            <div className="w-12 h-12 border-4 border-primary-100 dark:border-primary-900 border-t-primary-600 rounded-full animate-spin mb-6"></div>
            <h2 className="text-xl font-medium text-slate-800 dark:text-white">Autenticando...</h2>
            <p className="text-sm text-slate-800 dark:text-slate-200 mt-2">Verificando suas informações</p>
        </div>
      )}

      {/* --- STATE: INVITE FLOW --- */}
      {!isAuthLoading && viewStage === 'INVITE_FLOW' && (
          <div className="flex flex-col flex-1">
              {/* Invite UI Remains Same - Logic adjusted in handler */}
              <div className="text-center mb-6">
                 <div className="w-16 h-16 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-full mx-auto flex items-center justify-center mb-4 animate-pulse">
                    <Icon name="mail" size={32} />
                 </div>
                 <h2 className="text-xl font-bold text-slate-800 dark:text-white">Convite da Família</h2>
              </div>

              {inviteStatus === 'INVALID' ? (
                  <div className="text-center py-6">
                      <p className="text-red-500 font-bold">Link inválido.</p>
                      <Button onClick={() => setViewStage('LANDING')} variant="ghost" className="mt-4">Voltar</Button>
                  </div>
              ) : (
                  <form onSubmit={handleInviteLogin} className="space-y-4 flex-1">
                      <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-xl border border-slate-100 dark:border-slate-700 text-center mb-4">
                          <img src={invitedUser?.avatar} className="w-12 h-12 rounded-full mx-auto mb-2" />
                          <p className="font-bold text-slate-800 dark:text-white">{invitedUser?.name}</p>
                          <p className="text-xs text-slate-400">{invitedUser?.email}</p>
                      </div>

                      {inviteStatus === 'EXPIRED' && (
                          <div className="bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-800 p-3 rounded-xl">
                              <p className="text-xs text-red-800 dark:text-red-300 mb-2 font-bold">Convite Expirado</p>
                              <input 
                                  type="text" 
                                  maxLength={6}
                                  value={accessCodeInput}
                                  onChange={e => setAccessCodeInput(e.target.value)}
                                  className="w-full bg-white dark:bg-slate-800 border border-red-200 dark:border-red-700 rounded-lg py-3 px-4 text-center text-xl font-mono font-bold tracking-widest text-slate-900 dark:text-white"
                                  placeholder="Cód. 6 Dígitos"
                                  required
                              />
                          </div>
                      )}

                      <div>
                          <input 
                                type="email" 
                                value={newEmail}
                                onChange={e => setNewEmail(e.target.value)}
                                className={`w-full bg-white dark:bg-slate-800 border ${newEmail.toLowerCase() === invitedUser?.email.toLowerCase() ? 'border-primary-500' : 'border-slate-300 dark:border-slate-600'} rounded-md py-3 px-4 focus:ring-2 focus:ring-green-500 outline-none text-slate-900 dark:text-white`}
                                placeholder="Confirme seu email"
                                required
                            />
                      </div>

                      <Button type="submit" fullWidth className="mt-4">Entrar na Família</Button>
                  </form>
              )}
          </div>
      )}

      {/* --- STATE: LANDING --- */}
      {!isAuthLoading && viewStage === 'LANDING' && (
        <div className="flex flex-col items-center flex-1 justify-center animate-fade-in">
            <div className="w-20 h-20 bg-primary-50 dark:bg-primary-900/30 rounded-2xl flex items-center justify-center text-primary-600 dark:text-primary-400 mb-6 shadow-sm border border-primary-100 dark:border-primary-800">
                <Icon name="savings" size={40} filled />
            </div>
            
            <h1 className="text-2xl font-bold text-slate-800 dark:text-white mb-2 tracking-tight">UniFinan</h1>
            <p className="text-slate-800 dark:text-slate-200 text-center mb-8 text-sm leading-relaxed max-w-[260px]">
                Controle financeiro inteligente para casais que sonham juntos.
            </p>

            <button 
                onClick={handleGoogleLogin}
                disabled={isAuthLoading}
                className="w-full flex items-center justify-center gap-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-medium py-3 px-4 rounded-full transition-all shadow-sm active:scale-95 group relative overflow-hidden disabled:opacity-70 disabled:cursor-not-allowed"
            >
                <div className="absolute inset-0 w-full h-full bg-slate-50 dark:bg-slate-700 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <div className="relative flex items-center gap-3">
                    <GoogleLogo />
                    <span>Entrar com Google</span>
                </div>
            </button>
            
            {/* Show "Ambiente Seguro" text only in Real Mode to assure users, or "Simulado" in Demo */}
            <p className="mt-8 text-[10px] text-slate-400 dark:text-slate-400 text-center">
                {isDemoMode ? 'Ambiente seguro simulado.' : 'Login seguro via Supabase Auth.'}
            </p>
            
            {/* Link to trigger email login manual flow */}
            {!isDemoMode && (
                <button onClick={() => setViewStage('CREATE_EMAIL')} className="mt-2 text-xs text-primary-600 dark:text-primary-400 hover:underline">
                    Ou entrar com email
                </button>
            )}
        </div>
      )}

      {/* --- STATE: ACCOUNT CHOOSER (DEMO ONLY) --- */}
      {!isAuthLoading && viewStage === 'CHOOSER' && isDemoMode && (
          <div className="flex flex-col flex-1 animate-fade-in">
              <div className="text-center mb-6">
                 <h2 className="text-xl font-medium text-slate-800 dark:text-white">Escolha uma conta</h2>
              </div>

              <div className="flex-1 overflow-y-auto max-h-[300px] -mx-8 px-8 space-y-1">
                 {savedAccounts.map(acc => (
                    <div 
                       key={acc.id}
                       onClick={() => executeDemoLogin(acc)}
                       className="w-full py-3 flex items-center gap-4 hover:bg-slate-50 dark:hover:bg-slate-800 p-2 rounded-xl transition-colors cursor-pointer group relative"
                    >
                       <img src={acc.avatar} alt={acc.name} className="w-10 h-10 rounded-full border border-slate-100 dark:border-slate-700 shadow-sm" />
                       <div className="flex-1">
                          <p className="font-bold text-slate-700 dark:text-slate-200 text-sm group-hover:text-slate-900 dark:group-hover:text-white">{acc.name}</p>
                          <p className="text-xs text-slate-800 dark:text-slate-200">{acc.email}</p>
                       </div>
                       <button 
                            onClick={(e) => removeAccount(e, acc.id)}
                            className="p-2 text-slate-400 dark:text-slate-400 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full transition-colors"
                       >
                           <Icon name="close" size={16} />
                       </button>
                    </div>
                 ))}
                 
                 <div className="border-t border-slate-100 dark:border-slate-700 my-2 pt-2"></div>

                 <button 
                   onClick={() => { setNewEmail(''); setNewName(''); setViewStage('CREATE_EMAIL'); }}
                   className="w-full py-3 flex items-center gap-4 hover:bg-slate-50 dark:hover:bg-slate-800 p-2 rounded-xl transition-colors text-left"
                 >
                    <div className="w-10 h-10 rounded-full flex items-center justify-center bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-200">
                       <Icon name="person_add" size={20} />
                    </div>
                    <p className="font-medium text-slate-700 dark:text-slate-200 text-sm">Adicionar outra conta</p>
                 </button>
              </div>
          </div>
      )}

      {/* --- STATE: CREATE/LOGIN (EMAIL) --- */}
      {!isAuthLoading && viewStage === 'CREATE_EMAIL' && (
          <form onSubmit={handleCreateNext} className="flex flex-col flex-1 animate-fade-in">
             <div className="text-center mb-10">
                 <div className="flex justify-center mb-4">
                    <GoogleLogo />
                 </div>
                 <h2 className="text-2xl font-medium text-slate-900">Fazer login</h2>
                 <p className="text-base text-slate-800 mt-2">{isDemoMode ? 'Use sua Conta do Google' : 'Receba um link de acesso'}</p>
              </div>

              <div className="flex-1 space-y-8">
                 <div className="relative group">
                    <input 
                       type="email" 
                       id="email_input"
                       value={newEmail}
                       onChange={e => setNewEmail(e.target.value)}
                       className="peer w-full h-14 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded px-3 pt-4 text-base text-slate-900 dark:text-white focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 placeholder-transparent transition-all"
                       placeholder="Email"
                       autoFocus
                       required
                    />
                    <label 
                        htmlFor="email_input"
                        className="absolute left-3 top-4 text-base text-slate-800 dark:text-slate-200 transition-all 
                                   peer-placeholder-shown:text-base peer-placeholder-shown:top-4 peer-placeholder-shown:text-slate-800 dark:peer-placeholder-shown:text-slate-400 
                                   peer-focus:top-1 peer-focus:text-xs peer-focus:text-blue-600 
                                   bg-white dark:bg-slate-800 px-1 pointer-events-none"
                    >
                       Email ou telefone
                    </label>
                 </div>
                 
                 {isDemoMode && (
                     <div className="text-sm text-blue-700 font-bold cursor-pointer hover:bg-blue-50 w-fit px-1 rounded">
                        Esqueceu seu e-mail?
                     </div>
                 )}

                 <div className="text-sm text-slate-800">
                    {!isDemoMode && 'Enviaremos um Magic Link seguro para seu email.'}
                    {isDemoMode && <span>Não está no seu computador? Use o modo Convidado para fazer login com privacidade. <span className="text-blue-700 font-bold cursor-pointer">Saiba mais</span></span>}
                 </div>
              </div>

              <div className="flex justify-between items-center mt-10">
                 <button type="button" onClick={() => setViewStage(savedAccounts.length > 0 && isDemoMode ? 'CHOOSER' : 'LANDING')} className="text-blue-600 dark:text-blue-400 font-bold text-sm hover:bg-blue-50 dark:hover:bg-blue-900/20 px-4 py-2 rounded transition-colors">
                    {isDemoMode && savedAccounts.length > 0 ? 'Tentar outra conta' : 'Voltar'}
                 </button>
                 <button type="submit" className="bg-blue-600 dark:bg-blue-700 text-white font-bold text-sm px-6 py-2 rounded-full hover:bg-blue-700 dark:hover:bg-blue-800 shadow-sm transition-colors">
                    Avançar
                 </button>
              </div>
          </form>
      )}

      {/* --- STATE: CREATE (NAME) - DEMO ONLY --- */}
      {!isAuthLoading && viewStage === 'CREATE_NAME' && isDemoMode && (
          <form onSubmit={handleCreateNext} className="flex flex-col flex-1 animate-fade-in">
             <div className="text-center mb-10">
                 <div className="flex justify-center mb-4">
                    <GoogleLogo />
                 </div>
                 <h2 className="text-2xl font-medium text-slate-900 dark:text-white">Bem-vindo(a)</h2>
                 <div className="flex items-center justify-center gap-2 mt-2 py-1 px-3 border border-slate-300 dark:border-slate-600 rounded-full w-fit mx-auto cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors" onClick={() => setViewStage('CREATE_EMAIL')}>
                    <Icon name="account_circle" size={18} className="text-slate-800 dark:text-slate-200" />
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-200">{newEmail}</span>
                    <Icon name="keyboard_arrow_down" size={18} className="text-slate-800 dark:text-slate-200" />
                 </div>
              </div>

              <div className="flex-1 space-y-8">
                 <div className="relative group">
                    <input 
                       type="text" 
                       id="name_input"
                       value={newName}
                       onChange={e => setNewName(e.target.value)}
                       className="peer w-full h-14 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded px-3 pt-4 text-base text-slate-900 dark:text-white focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 placeholder-transparent transition-all"
                       placeholder="Nome"
                       autoFocus
                       required
                    />
                    <label 
                        htmlFor="name_input"
                        className="absolute left-3 top-4 text-base text-slate-800 dark:text-slate-200 transition-all 
                                   peer-placeholder-shown:text-base peer-placeholder-shown:top-4 peer-placeholder-shown:text-slate-800 dark:peer-placeholder-shown:text-slate-400 
                                   peer-focus:top-1 peer-focus:text-xs peer-focus:text-blue-600 
                                   bg-white dark:bg-slate-800 px-1 pointer-events-none"
                    >
                       Seu nome completo
                    </label>
                 </div>
                 <p className="text-sm text-slate-800 dark:text-slate-200">
                    Como devemos chamar você no aplicativo?
                 </p>
              </div>

              <div className="flex justify-end mt-10">
                 <button type="submit" className="bg-blue-600 dark:bg-blue-700 text-white font-bold text-sm px-6 py-2 rounded-full hover:bg-blue-700 dark:hover:bg-blue-800 shadow-sm transition-colors">
                    Entrar
                 </button>
              </div>
          </form>
      )}

    </div>
  );
};
