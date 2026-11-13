# `/settings` — Configurações

Arquivo: `src/pages/settings/ui/SettingsView.tsx` · Acesso: privada · Sem header nem nav inferior (usa `PageHeader`; título traduzido). Entrada: sidebar "Configurações".

## Objetivo

Preferências do app: tema, privacidade, idioma, organização do início, lembretes, integrações e conta.

## Seções (ordem)

### Aparência
`SegmentedControl` **Tema**: Claro / Escuro / Sistema (`useTheme().setTheme`). Com "Sistema": "Segue a configuração do seu aparelho.". É o mesmo estado do botão de tema do header.

### Privacidade e idioma
- Switch **"Ocultar valores"** ("Esconde saldos e valores em todas as telas"): `toggleBalanceVisibility`.
- **Idioma**: Português / English / Español (`setLanguage`).
- **Personalizar Home** (abre o modal "Organizar dashboard").

### Notificações
Preferências salvas em `settings.notificationSchedule`:
- **Lembrete diário** (Switch) + horário (`type=time`).
- **Resumo semanal** (Switch) + dia da semana (Dom, Seg, ... com `aria-label` do nome completo) + horário.
- **Vencimento de fatura** (Switch).
Nota na tela: "Estas preferências ficam salvas neste aparelho; o envio de lembretes ainda não está ativo."

### Integrações
- **Importar Fatura PDF** → `/import-invoice`.
- **Open Finance**: selo "Em breve" (sem ação; `connectOpenFinance` existe no provider, mas nenhuma tela o chama).

### Conta
Avatar com iniciais, nome e e-mail; botão **"Sair da conta"** abre o modal "Sair da conta?" ("Seus dados continuam salvos. Para voltar, entre de novo.").

Rodapé: "UniFinan versão <versão do `package.json`>".

### Modal "Organizar dashboard"
Lista os cards **visíveis** com setas de mover para cima/baixo; "Confirmar" só fecha. **Não mostra nem oculta cards** (isso é feito no "Organizar início" do dashboard). O nome do card do gráfico usa `t('sidebar.extract')` ("Extrato Completo").

## Estados

Estático; as preferências persistem: demo no estado inteiro, real em `localStorage['finance_app_prefs']` (relidas na inicialização).

## Dados

Lê `settings`, `user`. Escreve: `setTheme`, `toggleBalanceVisibility`, `setLanguage`, `updateDashboardLayout`, `updateNotificationPreferences`, `logout`.

## Não existe na UI

Biometria e PIN (`toggleBiometrics`, `unlockApp` e `settings.security` existem no provider/estado, sem tela), push (OneSignal), Open Finance real.

## Cobertura e2e

`management.spec.ts` (Configurações): seções principais, tema Escuro/Claro aplica/remove `.dark`, o tema é o mesmo do header, switch "Ocultar valores" com nome acessível e mascara o dashboard, idioma English e volta, switches de notificação com nome acessível, "Personalizar Home" abre o diálogo, "Sair da conta" leva ao login.

## Problemas conhecidos

- Lembretes e push não enviam nada; só salvam preferências.
- O modal "Organizar dashboard" daqui só reordena e rotula o gráfico como "Extrato Completo" (README, N9).
- i18n cobre pouco do app (README, R13).
