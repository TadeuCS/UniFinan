import React, { useState, useEffect } from 'react';
import { useApp } from '@app/providers/AppProvider';
import { Icon, Button, IconButton, Input, Modal, SegmentedControl } from '@shared/ui';
import { User } from '@shared/types';
import { PageHeader, CARD_CLASS } from './PageHeader';

const initials = (name: string) => name.split(' ').filter(Boolean).slice(0, 2).map(p => p[0]?.toUpperCase()).join('');

export const MembersView: React.FC = () => {
  const { user, familyMembers, addMember, removeMember, refreshMemberInvite, generateMemberAccessCode } = useApp();
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState<User | null>(null);
  const [memberToRemove, setMemberToRemove] = useState<User | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'MEMBER' | 'ADMIN'>('MEMBER');
  const [timeLeft, setTimeLeft] = useState('');
  const [copied, setCopied] = useState(false);

  const isAdminUser = user?.role === 'ADMIN';
  // sempre le o membro atual (o convite pode ser renovado enquanto o modal esta aberto)
  const current = selectedMember ? familyMembers.find(m => m.id === selectedMember.id) ?? null : null;

  useEffect(() => {
    if (!current?.inviteExpiresAt) { setTimeLeft(''); return; }
    const expire = new Date(current.inviteExpiresAt).getTime();
    const tick = () => {
      const dist = expire - Date.now();
      if (dist < 0) { setTimeLeft('Expirado'); return; }
      const minutes = Math.floor(dist / 60000);
      const seconds = Math.floor((dist % 60000) / 1000);
      setTimeLeft(`${minutes}:${String(seconds).padStart(2, '0')}`);
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [current?.inviteExpiresAt]);

  const inviteUrl = current?.inviteToken ? `${window.location.origin}${window.location.pathname}#/login?invite=${current.inviteToken}` : '';

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    addMember({ name: name.trim(), email: email.trim(), role, permissions: { canManageTransactions: true, canViewReports: true } });
    setIsInviteModalOpen(false);
    setName(''); setEmail(''); setRole('MEMBER');
  };

  const handleShareWhatsapp = () => {
    if (!current?.inviteToken) return;
    const message = `Olá ${current.name}, aqui está seu link de acesso ao UniFinan: ${inviteUrl}\n\n(Válido por 5 minutos)`;
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank', 'noopener');
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const confirmRemove = () => {
    if (memberToRemove) removeMember(memberToRemove.id);
    setMemberToRemove(null);
  };

  return (
    <div className="pb-20 space-y-4 animate-fade-in">
      <PageHeader title="Membros" />
      <p className="text-sm text-slate-600 dark:text-slate-400 -mt-3">Quem participa vê as mesmas contas, cartões e metas.</p>

      {!isAdminUser && (
        <div className="bg-warning-100 dark:bg-warning-500/15 p-4 rounded-xl text-warning-800 dark:text-warning-300 text-sm flex items-start gap-2">
          <Icon name="lock" size={18} className="mt-0.5" />
          <span>Você é um membro visualizador. Apenas administradores podem gerenciar convites e membros.</span>
        </div>
      )}

      <ul className="space-y-3">
        {familyMembers.map(member => {
          const isSelf = member.id === user?.id;
          const isPending = member.status === 'PENDING';
          return (
            <li key={member.id} className={`${CARD_CLASS} p-4 flex items-center gap-3`}>
              <div className="size-11 rounded-full bg-accent-100 dark:bg-accent-500/15 text-accent-800 dark:text-accent-300 flex items-center justify-center font-bold shrink-0" aria-hidden="true">
                {initials(member.name)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2 flex-wrap">
                  <span className="truncate">{member.name}</span>
                  {isSelf && <span className="text-xs font-semibold bg-primary-100 dark:bg-primary-500/15 text-primary-800 dark:text-primary-400 px-2 py-0.5 rounded-full">Você</span>}
                  {isPending && <span className="text-xs font-semibold bg-warning-100 dark:bg-warning-500/15 text-warning-800 dark:text-warning-300 px-2 py-0.5 rounded-full">Convite pendente</span>}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400 truncate">{member.email} · {member.role === 'ADMIN' ? 'Administrador' : 'Membro'}</p>
              </div>
              {isAdminUser && isPending && (
                <IconButton icon="link" variant="ghost" label={`Ver convite de ${member.name}`} onClick={() => setSelectedMember(member)} />
              )}
              {isAdminUser && !isSelf && (
                <IconButton icon="delete" variant="ghost" label={`Remover ${member.name}`} onClick={() => setMemberToRemove(member)} />
              )}
            </li>
          );
        })}
      </ul>

      {isAdminUser && (
        <Button fullWidth variant="secondary" onClick={() => setIsInviteModalOpen(true)} icon={<Icon name="person_add" size={20} />}>Convidar</Button>
      )}

      <Modal isOpen={isInviteModalOpen} onClose={() => setIsInviteModalOpen(false)} title="Convidar membro">
        <form onSubmit={handleAddMember} className="space-y-4">
          <Input label="Nome" fullWidth value={name} onChange={e => setName(e.target.value)} autoComplete="off" required />
          <Input label="E-mail" type="email" fullWidth value={email} onChange={e => setEmail(e.target.value)} autoComplete="off" required />
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100 mb-2">Papel</p>
            <SegmentedControl
              fullWidth
              value={role}
              onChange={setRole}
              options={[{ value: 'MEMBER', label: 'Membro' }, { value: 'ADMIN', label: 'Admin' }]}
            />
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-2">
              {role === 'ADMIN' ? 'Também gerencia membros e convites.' : 'Lança e edita transações.'}
            </p>
          </div>
          <Button type="submit" fullWidth>Gerar convite</Button>
        </form>
      </Modal>

      <Modal isOpen={!!current} onClose={() => setSelectedMember(null)} title="Convite de acesso">
        {current && (
          <div className="space-y-4">
            <div className="text-center">
              <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">{current.name}</p>
              <p className="text-sm text-slate-600 dark:text-slate-400">{current.email}</p>
            </div>
            {timeLeft && (
              <p className="text-sm text-center text-slate-700 dark:text-slate-300">
                {timeLeft === 'Expirado' ? 'Link expirado. Gere um novo.' : <>O link vale por mais <span className="font-semibold tabular-nums">{timeLeft}</span></>}
              </p>
            )}
            {current.accessCode && (
              <div className="bg-slate-100 dark:bg-slate-800 p-3 rounded-xl text-center">
                <p className="text-xs text-slate-600 dark:text-slate-400">Código de segurança</p>
                <p className="font-mono font-bold text-2xl tracking-widest text-slate-900 dark:text-slate-100">{current.accessCode}</p>
              </div>
            )}
            <Button onClick={handleCopy} fullWidth variant="secondary" icon={<Icon name={copied ? 'check' : 'content_copy'} size={20} />}>{copied ? 'Link copiado' : 'Copiar link'}</Button>
            <Button onClick={handleShareWhatsapp} fullWidth variant="secondary" icon={<Icon name="chat" size={20} />}>Enviar no WhatsApp</Button>
            <Button onClick={() => refreshMemberInvite(current.id)} fullWidth variant="secondary" icon={<Icon name="refresh" size={20} />}>Gerar novo link</Button>
            <Button onClick={() => generateMemberAccessCode(current.id)} fullWidth variant="secondary" icon={<Icon name="lock" size={20} />}>Gerar código de 6 dígitos</Button>
          </div>
        )}
      </Modal>

      <Modal isOpen={!!memberToRemove} onClose={() => setMemberToRemove(null)} title="Remover membro?">
        <div className="space-y-4">
          <p className="text-sm text-slate-700 dark:text-slate-300">{memberToRemove?.name} perde o acesso às contas, cartões e metas compartilhados.</p>
          <div className="grid grid-cols-2 gap-3">
            <Button variant="secondary" onClick={() => setMemberToRemove(null)}>Cancelar</Button>
            <Button variant="danger" onClick={confirmRemove}>Remover</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
