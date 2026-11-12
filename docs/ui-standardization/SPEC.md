# UniFinan — Padronização de UI: Spec e Plano

Mockup de referência: https://claude.ai/artifact/X9C3J1zdR2cZoA2KETyC3V (artboard "Sistema de UI").

## Objetivo
Um sistema de UI único: cores com significado, 4 raios, texto mínimo de 12px, componentes de `src/shared/ui` como fonte única. Corrigir os defeitos de base que impedem o tema de funcionar.

## Defeitos de base (verificados por build em 2026-11-11)
1. Tailwind v4 (`@tailwindcss/postcss`) ignora `tailwind.config.js`: `src/index.css` só tem `@import "tailwindcss";`, sem `@config`/`@theme`. Resultado: `bg-primary-*`, `danger-*`, `warning-*`, `accent-*`, `success-*` geram 0 regras de CSS (Button primário sai sem fundo).
2. `darkMode: 'class'` também é ignorado: `dark:` usa `prefers-color-scheme`, mas `useTheme`/`AppProvider` alternam a classe `.dark` no `<html>`. O botão de tema não controla os estilos `dark:`.
3. `npm run build` falha: `src/pages/goals/ui/Goals.tsx(140,12): error TS2304: Cannot find name 'EmptyState'`.
4. `src/pages/dashboard/ui/Dashboard.tsx`: `totalExpense: monthStats.totArthurpense` (typo; deve ser `monthStats.totalExpense` — confirmar o nome real no hook `useFinancialStats`).
5. 17 usos de `dark:text-slate-800` (texto escuro em fundo escuro) e outros `dark:*-slate-800` aplicados a texto.

## Tokens (fonte: `src/index.css`, bloco `@theme`)
- `@custom-variant dark (&:where(.dark, .dark *));`
- Escalas 50–950 de `primary` (emerald), `danger` (red), `warning` (amber), `accent` (indigo) com os mesmos hex do antigo `tailwind.config.js`. `success` = mesmos valores de `primary` (verde único no app).
- `--radius-card: 1.25rem;` → classe `rounded-card`.
- Remover `tailwind.config.js` (código morto). Keyframes/animações já existem em `index.css`; manter.

### Uso das cores
| Significado | Classe (claro) | Dark |
|---|---|---|
| Marca, botão primário, entrada/receita | `primary-700` (texto/fundo), suave `primary-50/100` | `primary-400` texto, `primary-500/15` fundo |
| Saída em lista | texto neutro `slate-900` + sinal “−” | `slate-100` |
| Erro, excluir, saldo negativo, orçamento estourado | `danger-700` (texto), `danger-600` (barra) | `danger-400` |
| Alerta, pendente, orçamento ≥ 90% | `warning-800` texto em `warning-100` | `warning-300` em `warning-500/15` |
| Ação secundária / info (scan, importar, cartão) | `accent-600` | `accent-400` |
| Texto | `slate-900`; secundário `slate-600` (nunca `slate-400` para texto) | `slate-100`; secundário `slate-400` |
| Borda / fundo / superfície | `slate-200` / `slate-100` / `white` | `slate-800` / `slate-950` / `slate-900` |
Mapa de migração: `emerald-*`/`green-*` → `primary-*`; `red-*`/`rose-*` → `danger-*`; `amber-*`/`yellow-*` → `warning-*`; `indigo-*`/`blue-*`/`violet-*` → `accent-*` (exceto cores de dados vindas do banco, como cor de conta/cartão/categoria, e as cores do gráfico Recharts — essas ficam).

### Raios (4 níveis)
`rounded-lg` (8px, chips internos) · `rounded-xl` (12px, botões, inputs, tiles, ícones) · `rounded-card` (20px, cards, modais, folhas) · `rounded-full` (pills, avatar, badge). Trocar `rounded-md`→`rounded-lg`; `rounded-2xl`→`rounded-xl` em controles e `rounded-card` em cards; `rounded-3xl`, `rounded-[2rem]`, `rounded-[2.5rem]`→`rounded-card`.

### Tipografia
Inter. Tamanhos: 12 (`text-xs`, legenda), 14 (`text-sm`, corpo), 16 (`text-base`, input e títulos de seção), 18–20 (`text-lg/xl`), 24 (`text-2xl`, título de página), 36 (`text-4xl`, saldo). Proibido `text-[9px]`, `text-[10px]`, `text-[11px]` → `text-xs`. Valores monetários com `tabular-nums`. Rótulos de campo: 14px `font-medium`, sem `uppercase`.

### Interação e acessibilidade
- Alvo de toque mínimo 44×44px (`min-h-11`, `size-11` em botões de ícone).
- Inputs com `text-base` (16px; evita zoom no iOS), `id` + `<label htmlFor>`, erro com `aria-invalid`, `aria-describedby` e ícone + texto.
- Foco visível: `focus-visible:ring-2 ring-primary-500 ring-offset-2` (trocar `green-500`).
- Botões de ícone com `aria-label` em pt-BR.

## Componentes `src/shared/ui` (Fase 1)
- **Button**: variantes `primary` (`bg-primary-700 hover:bg-primary-800 text-white`), `secondary` (borda `slate-300`, fundo branco), `ghost`, `danger` (`bg-danger-700`), `warning`; `rounded-xl`, `min-h-11 px-5 text-[15px] font-semibold`; tamanho `lg` = `min-h-13`. Sem sombras coloridas. Manter API atual (props existentes continuam funcionando; `fab` mantido).
- **Card**: padrão `rounded-card`, `bg-white border border-slate-200 dark:bg-slate-900 dark:border-slate-800`; remover variante `gradient` visualmente (mapear para `outlined`), manter a prop `rounded` mas com valores mapeados aos 4 níveis.
- **Input / Select**: conforme Interação; label 14px; borda `slate-300`; altura 48px.
- **Badge**: tons `success|warning|danger|info|neutral` com pares da tabela; `text-xs font-semibold rounded-full`.
- **IconButton**: 44px, `rounded-xl`, `aria-label` obrigatório na tipagem.
- **Switch**: `role="switch"` + `aria-checked`; trilho `primary-700` ligado.
- **SegmentedControl, DateNavigator, EmptyState, StatCard, Avatar, Modal, Sidebar, CategorySelector, IconSelect, SkeletonTransaction, ThemeToggle**: só tokens, raios e tamanhos acima; ThemeToggle com `aria-label` pt-BR e 44px.

## Fora de escopo
Novas funcionalidades, mudanças de dados/Supabase, i18n de textos existentes, troca de biblioteca de ícones, redesenho do gráfico, os 157 warnings de lint pré-existentes (não aumentar).

## Critérios de aceite (todas as fases)
- `npx tsc --noEmit` sem erros; `npx vite build` ok; `npx eslint src` sem erros e sem aumento de warnings frente ao branch base.
- No CSS gerado (`dist/assets/*.css`) existem regras para `.bg-primary-700`, `.bg-danger-700`, `.rounded-card`, e o seletor `dark:` usa `.dark`, não `prefers-color-scheme`.
- Arquivos tocados: zero `text-[9px]|text-[10px]|text-[11px]`, zero `dark:text-slate-800`, zero `rounded-[2rem]|rounded-[2.5rem]|rounded-3xl`, zero `emerald-|green-|red-|rose-|amber-|indigo-|blue-` em classes Tailwind (exceto as exceções de dados listadas).
- Comportamento e API pública dos componentes preservados.

## Plano
**Fase 1 — Base (1 agente, branch `ui/fase-1-base`)**: defeitos 1–5, tokens em `index.css`, remover `tailwind.config.js`, corrigir `focus-ring`/`::selection`/`input:focus` em `index.css`, todos os componentes de `src/shared/ui`, e `Dashboard.tsx` só para o typo e para usar o `DateNavigator` de `shared/ui` no lugar do inline. Copiar este arquivo para `docs/ui-standardization/SPEC.md`. PR → review → merge.

**Fase 2 — Telas (4 agentes em paralelo, cada um em worktree próprio a partir do main com a Fase 1)**:
- 2A `ui/fase-2a-shell`: `src/app/layouts/*`, `src/widgets/**`, `src/pages/dashboard/**`. Nav inferior: rótulos 12px; renomear "Sonhos"→"Metas" e "Jogar"→"Conquistas"; remover blobs/gradiente do BalanceCard; QuickActions em tiles brancos com ícone colorido (ver mockup).
- 2B `ui/fase-2b-transacoes`: `src/pages/transactions/**`.
- 2C `ui/fase-2c-contas-metas`: `src/pages/accounts/**`, `src/pages/credit-cards/**`, `src/pages/goals/**`, `src/pages/gamification/**`.
- 2D `ui/fase-2d-config-auth`: `src/pages/settings/**`, `src/pages/auth/**`.
Cada agente só edita seus diretórios. Preferir componentes de `shared/ui` a markup repetido quando a troca for direta. PR por branch → review independente → merge.
