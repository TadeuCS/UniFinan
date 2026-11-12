import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useApp } from '@app/providers/AppProvider';
import { useTheme } from '@shared/hooks';
import { Icon, Button, IconButton, Modal, Switch, SegmentedControl } from '@shared/ui';
import { DashboardCardType, ThemeSetting, NotificationSchedule } from '@shared/types';
import { ALL_DASHBOARD_CARDS } from '@shared/config/constants';
import { version as APP_VERSION } from '../../../../package.json';
import { PageHeader, CARD_CLASS } from './PageHeader';

type WeekDay = NotificationSchedule['weeklyDay'];
const WEEK_DAYS: { code: WeekDay; short: string; full: string }[] = [
  { code: 'DOM', short: 'Dom', full: 'Domingo' },
  { code: 'SEG', short: 'Seg', full: 'Segunda' },
  { code: 'TER', short: 'Ter', full: 'Terça' },
  { code: 'QUA', short: 'Qua', full: 'Quarta' },
  { code: 'QUI', short: 'Qui', full: 'Quinta' },
  { code: 'SEX', short: 'Sex', full: 'Sexta' },
  { code: 'SAB', short: 'Sáb', full: 'Sábado' },
];

const SectionTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h3 className="text-sm font-semibold text-slate-600 dark:text-slate-400 mb-2 px-1">{children}</h3>
);

const IconBadge: React.FC<{ name: string }> = ({ name }) => (
  <div className="size-10 bg-slate-100 dark:bg-slate-800 rounded-xl flex items-center justify-center text-slate-700 dark:text-slate-300 shrink-0">
    <Icon name={name} size={20} />
  </div>
);

const Row: React.FC<{ icon: string; title: string; description?: string; children?: React.ReactNode }> = ({ icon, title, description, children }) => (
  <div className="p-4 flex items-center justify-between gap-3 min-h-16">
    <div className="flex items-center gap-3 min-w-0">
      <IconBadge name={icon} />
      <div className="min-w-0">
        <p className="font-medium text-slate-900 dark:text-slate-100">{title}</p>
        {description && <p className="text-xs text-slate-600 dark:text-slate-400">{description}</p>}
      </div>
    </div>
    {children}
  </div>
);

const timeInputClass = 'min-h-11 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 text-base text-slate-900 dark:text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500';

export const SettingsView: React.FC = () => {
  const { settings, toggleBalanceVisibility, setLanguage, user, logout, updateDashboardLayout, updateNotificationPreferences } = useApp();
  const { preference, setTheme } = useTheme();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [isLayoutModalOpen, setIsLayoutModalOpen] = useState(false);
  const [isLogoutOpen, setIsLogoutOpen] = useState(false);

  const CARD_NAMES: Record<DashboardCardType, string> = {
    BALANCE: t('common.balance'),
    ACCOUNTS: t('sidebar.accounts'),
    CREDIT_CARDS: t('sidebar.cards'),
    BUDGETS: t('sidebar.budgets'),
    EXPENSES_CHART: t('sidebar.extract'),
    GAMIFICATION: t('sidebar.gamification')
  };

  const currentLayout = settings.dashboardLayout?.length ? settings.dashboardLayout : ALL_DASHBOARD_CARDS;
  const sched = settings.notificationSchedule;
  const weeklyDayInfo = WEEK_DAYS.find(d => d.code === sched.weeklyDay);

  const moveItem = (index: number, direction: 'UP' | 'DOWN') => {
    const next = [...currentLayout];
    const target = direction === 'UP' ? index - 1 : index + 1;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    updateDashboardLayout(next);
  };

  const confirmLogout = () => {
    setIsLogoutOpen(false);
    logout();
  };

  return (
    <div className="pb-20 space-y-6 animate-fade-in">
      <PageHeader title={t('settings.title')} />

      <section aria-label="Aparência">
        <SectionTitle>Aparência</SectionTitle>
        <div className={`${CARD_CLASS} p-4 space-y-3`}>
          <p className="font-medium text-slate-900 dark:text-slate-100">Tema</p>
          <SegmentedControl<ThemeSetting>
            fullWidth
            value={preference}
            onChange={setTheme}
            options={[{ value: 'light', label: 'Claro' }, { value: 'dark', label: 'Escuro' }, { value: 'system', label: 'Sistema' }]}
          />
          {preference === 'system' && <p className="text-xs text-slate-600 dark:text-slate-400">Segue a configuração do seu aparelho.</p>}
        </div>
      </section>

      <section aria-label="Privacidade e idioma">
        <SectionTitle>Privacidade e idioma</SectionTitle>
        <div className={`${CARD_CLASS} divide-y divide-slate-200 dark:divide-slate-800`}>
          <Row icon={settings.isBalanceHidden ? 'visibility_off' : 'visibility'} title={t('settings.hideBalance')} description="Esconde saldos e valores em todas as telas">
            <Switch checked={settings.isBalanceHidden} onChange={toggleBalanceVisibility} label="Ocultar valores" />
          </Row>
          <div className="p-4 space-y-3">
            <p className="font-medium text-slate-900 dark:text-slate-100">{t('settings.language')}</p>
            <SegmentedControl
              fullWidth
              value={settings.language}
              onChange={setLanguage}
              options={[{ value: 'pt-BR', label: 'Português' }, { value: 'en-US', label: 'English' }, { value: 'es-ES', label: 'Español' }]}
            />
          </div>
          <button
            onClick={() => setIsLayoutModalOpen(true)}
            className="w-full text-left hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors rounded-b-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
          >
            <Row icon="dashboard_customize" title={t('settings.customizeHome')} description="Reorganize os cards da tela inicial">
              <Icon name="chevron_right" className="text-slate-500" />
            </Row>
          </button>
        </div>
      </section>

      <section aria-label="Notificações">
        <SectionTitle>{t('settings.notifications')}</SectionTitle>
        <div className={`${CARD_CLASS} divide-y divide-slate-200 dark:divide-slate-800`}>
          <div>
            <Row icon="edit_calendar" title="Lembrete diário" description="Registrar os gastos do dia">
              <Switch checked={sched.dailyReminder} onChange={v => updateNotificationPreferences({ dailyReminder: v })} label="Lembrete diário" />
            </Row>
            {sched.dailyReminder && (
              <div className="px-4 pb-4 flex items-center gap-3">
                <label htmlFor="daily-time" className="text-sm text-slate-700 dark:text-slate-300">Horário</label>
                <input id="daily-time" type="time" value={sched.dailyTime} onChange={e => updateNotificationPreferences({ dailyTime: e.target.value })} className={timeInputClass} />
              </div>
            )}
          </div>

          <div>
            <Row icon="summarize" title="Resumo semanal" description="Orçamentos e metas da semana">
              <Switch checked={sched.weeklyReport} onChange={v => updateNotificationPreferences({ weeklyReport: v })} label="Resumo semanal" />
            </Row>
            {sched.weeklyReport && (
              <div className="px-4 pb-4 space-y-3">
                <div role="group" aria-label="Dia do resumo" className="grid grid-cols-7 gap-1">
                  {WEEK_DAYS.map(d => (
                    <button
                      key={d.code}
                      type="button"
                      aria-label={d.full}
                      aria-pressed={sched.weeklyDay === d.code}
                      onClick={() => updateNotificationPreferences({ weeklyDay: d.code })}
                      className={`min-h-11 rounded-xl text-sm font-semibold border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${sched.weeklyDay === d.code ? 'bg-primary-700 border-primary-700 text-white' : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'}`}
                    >
                      {d.short}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">Todo(a) {weeklyDayInfo?.full.toLowerCase()}</p>
                <div className="flex items-center gap-3">
                  <label htmlFor="weekly-time" className="text-sm text-slate-700 dark:text-slate-300">Horário do resumo</label>
                  <input id="weekly-time" type="time" value={sched.weeklyTime} onChange={e => updateNotificationPreferences({ weeklyTime: e.target.value })} className={timeInputClass} />
                </div>
              </div>
            )}
          </div>

          <Row icon="event_busy" title="Vencimento de fatura" description="Avisar perto do vencimento">
            <Switch checked={sched.billAlerts} onChange={v => updateNotificationPreferences({ billAlerts: v })} label="Vencimento de fatura" />
          </Row>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 px-1">Estas preferências ficam salvas neste aparelho; o envio de lembretes ainda não está ativo.</p>
      </section>

      <section aria-label="Integrações">
        <SectionTitle>{t('settings.integrations')}</SectionTitle>
        <div className={`${CARD_CLASS} divide-y divide-slate-200 dark:divide-slate-800`}>
          <button
            onClick={() => navigate('/import-invoice')}
            className="w-full text-left hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors rounded-t-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
          >
            <Row icon="upload_file" title={t('settings.importPdf')} description="Lê os itens da fatura do cartão">
              <Icon name="chevron_right" className="text-slate-500" />
            </Row>
          </button>
          <Row icon="account_balance" title={t('settings.openFinance')} description="Sincronizar bancos automaticamente">
            <span className="text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-3 py-1 rounded-full" aria-label="Open Finance em breve">Em breve</span>
          </Row>
        </div>
      </section>

      <section aria-label="Conta">
        <SectionTitle>Conta</SectionTitle>
        <div className={`${CARD_CLASS} divide-y divide-slate-200 dark:divide-slate-800`}>
          {user && (
            <div className="p-4 flex items-center gap-3">
              <div className="size-11 rounded-full bg-accent-100 dark:bg-accent-500/15 text-accent-800 dark:text-accent-300 flex items-center justify-center font-bold" aria-hidden="true">
                {user.name.split(' ').filter(Boolean).slice(0, 2).map(p => p[0]?.toUpperCase()).join('')}
              </div>
              <div className="min-w-0">
                <p className="font-medium text-slate-900 dark:text-slate-100 truncate">{user.name}</p>
                <p className="text-xs text-slate-600 dark:text-slate-400 truncate">{user.email}</p>
              </div>
            </div>
          )}
          <button
            onClick={() => setIsLogoutOpen(true)}
            className="w-full min-h-14 p-4 flex items-center gap-3 text-danger-700 dark:text-danger-400 hover:bg-danger-50 dark:hover:bg-danger-500/15 transition-colors rounded-b-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
          >
            <Icon name="logout" size={20} />
            <span className="font-semibold">Sair da conta</span>
          </button>
        </div>
      </section>

      <p className="text-center text-xs text-slate-600 dark:text-slate-400">UniFinan versão {APP_VERSION}</p>

      <Modal isOpen={isLogoutOpen} onClose={() => setIsLogoutOpen(false)} title="Sair da conta?">
        <div className="space-y-4">
          <p className="text-sm text-slate-700 dark:text-slate-300">Seus dados continuam salvos. Para voltar, entre de novo.</p>
          <div className="grid grid-cols-2 gap-3">
            <Button variant="secondary" onClick={() => setIsLogoutOpen(false)}>Cancelar</Button>
            <Button variant="danger" onClick={confirmLogout}>Sair</Button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={isLayoutModalOpen} onClose={() => setIsLayoutModalOpen(false)} title="Organizar dashboard">
        <div className="space-y-3">
          <p className="text-sm text-slate-600 dark:text-slate-400">Use as setas para mudar a ordem dos cards.</p>
          <ul className="space-y-2">
            {currentLayout.map((card, index) => (
              <li key={card} className="flex items-center justify-between gap-2 p-2 pl-4 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                <span className="font-medium text-slate-900 dark:text-slate-100">{CARD_NAMES[card]}</span>
                <div className="flex gap-1">
                  <IconButton icon="keyboard_arrow_up" variant="ghost" label={`Mover ${CARD_NAMES[card]} para cima`} disabled={index === 0} onClick={() => moveItem(index, 'UP')} />
                  <IconButton icon="keyboard_arrow_down" variant="ghost" label={`Mover ${CARD_NAMES[card]} para baixo`} disabled={index === currentLayout.length - 1} onClick={() => moveItem(index, 'DOWN')} />
                </div>
              </li>
            ))}
          </ul>
          <Button className="mt-2" fullWidth onClick={() => setIsLayoutModalOpen(false)}>{t('common.confirm')}</Button>
        </div>
      </Modal>
    </div>
  );
};
