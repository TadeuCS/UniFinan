import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useApp } from '@app/providers/AppProvider';
import { Icon, Button, IconButton, Input } from '@shared/ui';
import { User } from '@shared/types';

const safeStorage = {
  getItem: (key: string) => {
    try { return localStorage.getItem(key); } catch { return null; }
  },
  setItem: (key: string, value: string) => {
    try { localStorage.setItem(key, value); } catch { /* storage indisponivel */ }
  }
};

type Stage = 'LANDING' | 'CHOOSER' | 'EMAIL' | 'NAME' | 'INVITE' | 'LOADING';

const GoogleMark = () => (
  <svg className="size-5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
  </svg>
);

const BENEFITS = [
  'Saldo previsto do mês, não só o de hoje',
  'Importe a fatura do cartão em PDF',
  'Metas com quanto guardar por mês',
];

export const Login: React.FC = () => {
  const { login, isAuthLoading, familyMembers, activateMember, isDemoMode } = useApp();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [stage, setStage] = useState<Stage>('LANDING');
  const [invitedUser, setInvitedUser] = useState<User | null>(null);
  const [inviteStatus, setInviteStatus] = useState<'VALID' | 'EXPIRED' | 'INVALID'>('INVALID');
  const [accessCodeInput, setAccessCodeInput] = useState('');
  const [inviteError, setInviteError] = useState('');
  const [savedAccounts, setSavedAccounts] = useState<User[]>([]);
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  // true depois de confirmar o convite: activateMember apaga o token e o efeito abaixo nao deve reavaliar
  const activating = useRef(false);

  // Perfis salvos (demo)
  useEffect(() => {
    if (!isDemoMode) return;
    const stored = safeStorage.getItem('finance_saved_profiles');
    if (stored) {
      try { setSavedAccounts(JSON.parse(stored)); } catch (e) { console.error('Error parsing profiles', e); }
    }
  }, [isDemoMode]);

  // Convite: qualquer link com ?invite= abre a tela de convite; se nao for encontrado, mostra "Link invalido" (B22)
  const inviteToken = searchParams.get('invite');
  useEffect(() => {
    if (!inviteToken || activating.current) return;
    const member = familyMembers.find(m => m.inviteToken === inviteToken);
    if (member && member.status === 'PENDING') {
      setInvitedUser(member);
      setNewEmail(member.email);
      setInviteStatus(Date.now() < new Date(member.inviteExpiresAt || '').getTime() ? 'VALID' : 'EXPIRED');
    } else {
      setInvitedUser(null);
      setInviteStatus('INVALID');
    }
    setStage('INVITE');
  }, [inviteToken, familyMembers]);

  const startEmailFlow = () => {
    if (isDemoMode && savedAccounts.length > 0) setStage('CHOOSER');
    else setStage('EMAIL');
  };

  const executeDemoLogin = (user: User) => {
    setStage('LOADING');
    setTimeout(() => {
      login('DEMO', user);
      const updated = [...savedAccounts.filter(u => u.id !== user.id), user];
      setSavedAccounts(updated);
      safeStorage.setItem('finance_saved_profiles', JSON.stringify(updated));
      navigate('/');
    }, 600);
  };

  const handleInviteLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!invitedUser) return;
    if (newEmail.trim().toLowerCase() !== invitedUser.email.toLowerCase()) {
      setInviteError(`Este convite pertence a ${invitedUser.email}. Use o e-mail correto.`);
      return;
    }
    if (inviteStatus === 'EXPIRED' && accessCodeInput !== invitedUser.accessCode) {
      setInviteError('Código de segurança incorreto.');
      return;
    }
    setInviteError('');
    activating.current = true;
    activateMember(invitedUser.id);
    executeDemoLogin({ ...invitedUser, status: 'ACTIVE' });
  };

  const handleEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const email = newEmail.trim();
    if (!email) return;
    if (!isDemoMode) {
      login('EMAIL', { email });
      return;
    }
    const existing = savedAccounts.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (existing) executeDemoLogin(existing);
    else setStage('NAME');
  };

  const handleNameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nameValue = newName.trim();
    if (!nameValue) return;
    const colors = ['0D8ABC', 'E91E63', '9C27B0', '673AB7', '3F51B5', '009688', '4CAF50', 'FF9800', 'FF5722', '795548'];
    const bg = colors[nameValue.length % colors.length];
    executeDemoLogin({
      id: `user_${Date.now()}`,
      name: nameValue,
      email: newEmail.trim(),
      avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(nameValue)}&background=${bg}&color=fff&size=128&bold=true`,
      points: 0,
      role: 'ADMIN',
      permissions: { canManageTransactions: true, canViewReports: true }
    });
  };

  const removeAccount = (userId: string) => {
    const updated = savedAccounts.filter(u => u.id !== userId);
    setSavedAccounts(updated);
    safeStorage.setItem('finance_saved_profiles', JSON.stringify(updated));
    if (updated.length === 0) setStage('LANDING');
  };

  const Brand = ({ size = 'lg' }: { size?: 'sm' | 'lg' }) => (
    <div className={`${size === 'lg' ? 'size-16' : 'size-12'} bg-primary-700 rounded-xl flex items-center justify-center text-white mx-auto`} aria-hidden="true">
      <Icon name="savings" size={size === 'lg' ? 32 : 24} filled />
    </div>
  );

  const loading = stage === 'LOADING' || isAuthLoading;
  const backBtn = (to: Stage) => (
    <Button type="button" variant="ghost" onClick={() => setStage(to)}>Voltar</Button>
  );

  return (
    <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-card border border-slate-200 dark:border-slate-800 w-full animate-scale-in min-h-[480px] flex flex-col justify-center">
      {loading && (
        <div role="status" className="flex flex-col items-center text-center animate-fade-in">
          <div className="size-12 border-4 border-primary-100 dark:border-primary-900 border-t-primary-700 rounded-full animate-spin mb-6" />
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">Entrando...</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">Só um instante</p>
        </div>
      )}

      {!loading && stage === 'LANDING' && (
        <div className="animate-fade-in">
          <Brand />
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 text-center mt-4">UniFinan</h1>
          <p className="text-base text-slate-900 dark:text-slate-100 font-medium text-center mt-2">O dinheiro da casa, num lugar só.</p>
          <p className="text-sm text-slate-600 dark:text-slate-400 text-center mt-1">Contas, cartões e metas compartilhados com quem divide as despesas com você.</p>

          <ul className="mt-6 space-y-2">
            {BENEFITS.map(b => (
              <li key={b} className="flex items-start gap-2 text-sm text-slate-700 dark:text-slate-300">
                <Icon name="check_circle" size={18} className="text-primary-700 dark:text-primary-400 mt-0.5 shrink-0" filled />
                {b}
              </li>
            ))}
          </ul>

          <div className="mt-8 space-y-3">
            <Button
              fullWidth
              size="lg"
              variant="secondary"
              disabled={isAuthLoading || isDemoMode}
              onClick={() => login('GOOGLE')}
              icon={<GoogleMark />}
            >
              Continuar com Google
            </Button>
            {isDemoMode && (
              <p className="text-xs text-slate-600 dark:text-slate-400 text-center">Login com Google indisponível no modo demonstração.</p>
            )}
            <Button fullWidth size="lg" onClick={startEmailFlow} icon={<Icon name="mail" size={20} />}>
              {isDemoMode ? 'Entrar na demonstração' : 'Entrar com e-mail'}
            </Button>
          </div>

          <p className="mt-6 text-xs text-slate-600 dark:text-slate-400 text-center">
            {isDemoMode ? 'Modo demonstração: os dados ficam só neste aparelho.' : 'Enviamos um link de acesso para o seu e-mail. Sem senha para lembrar.'}
          </p>
        </div>
      )}

      {!loading && stage === 'CHOOSER' && isDemoMode && (
        <div className="animate-fade-in">
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 text-center mb-4">Escolha um perfil</h2>
          <ul className="space-y-1 max-h-[300px] overflow-y-auto">
            {savedAccounts.map(acc => (
              <li key={acc.id} className="flex items-center gap-1">
                <button
                  onClick={() => executeDemoLogin(acc)}
                  className="flex-1 min-h-14 flex items-center gap-3 p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                >
                  <img src={acc.avatar} alt="" className="size-10 rounded-full" />
                  <span className="min-w-0">
                    <span className="block font-semibold text-sm text-slate-900 dark:text-slate-100 truncate">{acc.name}</span>
                    <span className="block text-xs text-slate-600 dark:text-slate-400 truncate">{acc.email}</span>
                  </span>
                </button>
                <IconButton icon="close" variant="ghost" label={`Remover perfil ${acc.name}`} onClick={() => removeAccount(acc.id)} />
              </li>
            ))}
          </ul>
          <Button fullWidth variant="secondary" className="mt-4" icon={<Icon name="person_add" size={20} />} onClick={() => { setNewEmail(''); setNewName(''); setStage('EMAIL'); }}>
            Adicionar outro perfil
          </Button>
        </div>
      )}

      {!loading && stage === 'EMAIL' && (
        <form onSubmit={handleEmailSubmit} className="animate-fade-in space-y-6">
          <div className="text-center">
            <Brand size="sm" />
            <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mt-4">{isDemoMode ? 'Entrar na demonstração' : 'Entrar com e-mail'}</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{isDemoMode ? 'Use qualquer e-mail para criar um perfil local.' : 'Enviaremos um link de acesso seguro para o seu e-mail.'}</p>
          </div>
          <Input label="E-mail" type="email" fullWidth autoFocus required autoComplete="email" value={newEmail} onChange={e => setNewEmail(e.target.value)} placeholder="voce@email.com" />
          <div className="flex justify-between items-center gap-3">
            {backBtn(isDemoMode && savedAccounts.length > 0 ? 'CHOOSER' : 'LANDING')}
            <Button type="submit">{isDemoMode ? 'Continuar' : 'Enviar link'}</Button>
          </div>
        </form>
      )}

      {!loading && stage === 'NAME' && isDemoMode && (
        <form onSubmit={handleNameSubmit} className="animate-fade-in space-y-6">
          <div className="text-center">
            <Brand size="sm" />
            <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mt-4">Bem-vindo(a)</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{newEmail}</p>
          </div>
          <Input label="Como devemos chamar você?" fullWidth autoFocus required value={newName} onChange={e => setNewName(e.target.value)} autoComplete="name" />
          <div className="flex justify-between items-center gap-3">
            {backBtn('EMAIL')}
            <Button type="submit">Entrar</Button>
          </div>
        </form>
      )}

      {!loading && stage === 'INVITE' && (
        <div className="animate-fade-in space-y-5">
          <div className="text-center">
            <div className={`size-16 rounded-xl mx-auto flex items-center justify-center ${inviteStatus === 'INVALID' ? 'bg-danger-100 dark:bg-danger-500/15 text-danger-700 dark:text-danger-400' : 'bg-accent-100 dark:bg-accent-500/15 text-accent-700 dark:text-accent-400'}`} aria-hidden="true">
              <Icon name={inviteStatus === 'INVALID' ? 'link_off' : 'mail'} size={32} />
            </div>
            <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mt-4">Convite da família</h2>
          </div>

          {inviteStatus === 'INVALID' ? (
            <div className="text-center space-y-4" role="alert">
              <p className="font-semibold text-danger-700 dark:text-danger-400">Link inválido.</p>
              <p className="text-sm text-slate-600 dark:text-slate-400">Este convite não existe neste aparelho ou já foi usado. Peça um novo link a quem convidou você.</p>
              <Button variant="secondary" onClick={() => { setStage('LANDING'); navigate('/login', { replace: true }); }}>Voltar ao início</Button>
            </div>
          ) : (
            <form onSubmit={handleInviteLogin} className="space-y-4">
              <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-xl text-center">
                {invitedUser?.avatar && <img src={invitedUser.avatar} alt="" className="size-12 rounded-full mx-auto mb-2" />}
                <p className="font-semibold text-slate-900 dark:text-slate-100">{invitedUser?.name}</p>
                <p className="text-xs text-slate-600 dark:text-slate-400">{invitedUser?.email}</p>
              </div>

              {inviteStatus === 'EXPIRED' && (
                <div className="bg-danger-50 dark:bg-danger-500/15 p-3 rounded-xl space-y-2">
                  {invitedUser?.accessCode ? (
                    <>
                      <p className="text-sm font-semibold text-danger-700 dark:text-danger-400">Convite expirado. Digite o código de segurança de 6 dígitos.</p>
                      <Input label="Código de segurança" fullWidth inputMode="numeric" maxLength={6} value={accessCodeInput} onChange={e => setAccessCodeInput(e.target.value)} required />
                    </>
                  ) : (
                    <p className="text-sm font-semibold text-danger-700 dark:text-danger-400">Convite expirado. Peça um novo link a quem convidou você.</p>
                  )}
                </div>
              )}

              <Input label="Confirme seu e-mail" type="email" fullWidth value={newEmail} onChange={e => setNewEmail(e.target.value)} required error={inviteError || undefined} />
              <Button type="submit" fullWidth disabled={inviteStatus === 'EXPIRED' && !invitedUser?.accessCode}>Entrar na família</Button>
            </form>
          )}
        </div>
      )}
    </div>
  );
};
