# `/settings` — Configurações

Arquivo: `src/pages/settings/ui/ManagementViews.tsx` (`SettingsView`, `:581-974`) · Acesso: privada · Sem header nem nav inferior. Entrada: sidebar "Configurações".

## Objetivo

Preferências de aparência, idioma, layout da home, notificações, segurança e integrações; também tem o logout.

## Elementos (ordem)

### Bloco Geral
| Linha | Controle | Efeito real |
|---|---|---|
| "Tema Escuro" | Switch Claro/Escuro | `setTheme` → classe `.dark`. Conflita com o `ThemeToggle` do header; as classes `dark:` seguem o SO (ver [layout-global.md](layout-global.md)). |
| "Ocultar Saldos" | Switch Visível/Oculto | Alterna `isBalanceHidden`, que **não oculta nada** em nenhuma tela. |
| "Idioma do App" | 3 botões: Português / English / Español | `setLanguage` → `i18n.changeLanguage`. Traduz só uma parte da UI. |
| "Personalizar Home" | linha clicável | Abre o modal "Organizar Dashboard" (cópia do modal do dashboard; ver [layout-global.md](layout-global.md#modal-organizar-dashboard)). |

### Notificações Inteligentes
| Linha | Controles | Efeito real |
|---|---|---|
| Lembrete Diário ("Registrar gastos do dia") | Switch + `time` (padrão 20:00) | Só salva a preferência. |
| Resumo Semanal ("Revisar orçamento e metas") | Switch + 7 botões de dia (D S T Q Q S S) + `time` (09:00) | Só salva a preferência. Os botões mostram só a 1ª letra, então "S" aparece duas vezes (SEG/SEX/SAB) e "Q" duas (QUA/QUI) (`:802`). |
| Alertas de Contas ("Aviso de vencimento de fatura") | Switch | Só salva a preferência. |

### Segurança
| Linha | Controle | Efeito real |
|---|---|---|
| Biometria ("Usar TouchID/FaceID para entrar") | Switch | Alterna `biometricsEnabled`; **nada usa esse valor**. `unlockApp`/PIN `000000` existem no provider sem UI. |

### Integrações
| Linha | Controle | Efeito real |
|---|---|---|
| Open Finance ("Sincronizar bancos automaticamente") | Botão "Adicionar", ou selo "Disponível" se habilitado | O botão **não tem `onClick`** (`:895`). `connectOpenFinance` e `belvoService` nunca são chamados. |
| Importar Fatura PDF ("Conciliação automática via IA") | linha clicável | Navega para `/import-invoice`. |

### Rodapé
- Botão **"Sair da Conta"** → `logout`, sem confirmação. No demo, apaga todos os dados.
- Texto "UniFinan v1.2.0" (`:925`), mas `package.json` está em `1.1.8`.

## Estados

Sem estados vazio, carregando ou erro.

## Dados

Lê `settings`, `user`. Escreve `settings.*` (demo: `localStorage['finance_app_state_v4']`; real: `localStorage['finance_app_prefs']`, que não é relido na inicialização, a confirmar).

## Problemas de usabilidade e bugs suspeitos

1. **Vários controles sem efeito:** Ocultar Saldos, Biometria, as 3 notificações e Open Finance "Adicionar" (`:895`). O usuário acredita estar protegido ou notificado. **Média**.
2. Dois controles de tema divergentes; o tema não segue a escolha (classes `dark:` dependem do SO). **Média**.
3. Cada linha repete o ícone duas vezes: um à esquerda e outro dentro da "pílula" do switch, com o rótulo de estado ("Ativado/Desativado") redundante ao switch (`:645-657` etc.). Linhas muito largas no mobile.
4. Dias da semana ambíguos (S/S/S, Q/Q) (`:802`).
5. Logout sem confirmação, e no demo apaga os dados (`AppProvider.tsx:411-414`). **Alta** no demo.
6. Versão exibida divergente do pacote.
7. Preferências do modo real não persistem entre sessões (a confirmar).
8. Botão voltar sem `aria-label`; textos de descrição fixos em português.
