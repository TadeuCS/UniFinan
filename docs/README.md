# Documentação do UniFinan

Índice de `docs/`. Os documentos de telas descrevem o que o código **faz hoje** (estado final do `main`, `c28c08f`).

## Telas e funcionalidades

- [telas/README.md](telas/README.md): tabela de rotas, mapa de navegação, glossário, decisões, **riscos e pendências** e backlog de bugs (B1 a B36 com status real).
- [telas/FUNCIONALIDADES.md](telas/FUNCIONALIDADES.md): funcionalidades de ponta a ponta com status e cobertura e2e.
- [telas/layout-global.md](telas/layout-global.md): layout, sidebar, tema, `Modal`/`useDialog`, `ErrorBoundary`, `lazyWithRetry`, `PageFallback`.
- Uma página por tela em `telas/` (dashboard, transações, contas, cartões, categorias, orçamentos, metas, conquistas, membros, relatórios, configurações, login, notificações, importação de fatura e `not-found`).

## Padronização de UI

- [ui-standardization/SPEC.md](ui-standardization/SPEC.md): tokens, raios, tipografia, acessibilidade e componentes de `src/shared/ui`.
- [ui-standardization/CONTRATO-2L.md](ui-standardization/CONTRATO-2L.md): contrato de lógica, dados e segurança (APIs do provider, datas locais, migração SQL pendente no §7).
- [ui-standardization/PENDENTES-E2E.md](ui-standardization/PENDENTES-E2E.md): pendências de integração do e2e (concluídas).

## Arquitetura e guias

- [architecture.md](architecture.md), [CONSTITUTION.md](CONSTITUTION.md), [CHANGELOG.md](CHANGELOG.md), [UI_COMPONENTS_GUIDE.md](UI_COMPONENTS_GUIDE.md), [COMPONENT_ABSTRACTION_ANALYSIS.md](COMPONENT_ABSTRACTION_ANALYSIS.md) e `guidelines/` (ADRs). Podem estar anteriores à padronização de UI.

## Testes e2e

Suíte Playwright em `e2e/` (modo demo, sem backend; projetos `mobile` e `desktop`; porta 5199; fuso fixo `America/Sao_Paulo`; requisições externas bloqueadas). Bugs encontrados e regressões: `e2e/BUGS.md`.

| Spec | Cobre |
|---|---|
| `auth.spec.ts` | Login demo, sair, redirecionamentos, convite, deep link |
| `navigation.spec.ts` | Sidebar, drawer, nav inferior, Esc, 404, chunk com falha |
| `dashboard.spec.ts` | Dashboard, "Organizar início", tema, ocultar valores |
| `transactions.spec.ts` | Extrato, busca e filtros |
| `transaction-form.spec.ts` | Criar, editar, excluir, parcelado, fixo, transferência, cartão |
| `invoice-import.spec.ts` | Importação de fatura (sem chave de IA) |
| `accounts.spec.ts` | Contas: criar, detalhe, ajuste, excluir |
| `credit-cards.spec.ts` | Cartões: criar, editar, fatura |
| `goals.spec.ts` | Metas e aporte |
| `gamification.spec.ts` | Conquistas |
| `notifications.spec.ts` | Notificações |
| `management.spec.ts` | Membros, categorias, orçamentos, relatórios, configurações |

### Como rodar

```bash
npm ci
npx playwright install --with-deps chromium   # ou: npm run test:e2e:install
npm run test:e2e                              # contra o dev server (Vite, porta 5199)
npm run test:e2e:build                        # E2E_BUILD=1: contra o build de produção (vite build + preview)
npx playwright test e2e/accounts.spec.ts      # um spec
npm run test:e2e:ui                           # modo interativo
```

O `webServer` do Playwright sobe o app com `VITE_IS_DEMO_MODE=true` e `VITE_SKIP_LOGIN=true`; `PW_REUSE_SERVER=1` reaproveita um servidor já aberto. Em CI (`CI=1`) valem `forbidOnly` e 1 retry. Não depende de chave de IA: os testes de leitura de PDF e de recompensa validam o erro claro sem chave.
