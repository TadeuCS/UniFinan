# Guia de Uso dos Componentes UI - UniFinan

Este documento fornece exemplos práticos de uso de todos os componentes UI abstraídos do projeto.

---

## 🔴 Alta Prioridade

### IconButton

Botão circular/arredondado com ícone, ideal para ações rápidas.

**Props:**
- `icon`: string (nome do ícone Material Symbols)
- `size`: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' (padrão: 'md')
- `variant`: 'default' | 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'ghost'
- `shape`: 'circle' | 'rounded' | 'square' (padrão: 'circle')
- `iconFilled`: boolean (ícone preenchido)
- `label`: string (para acessibilidade)

**Exemplos:**

```tsx
import { IconButton } from '@shared/ui';

// Botão padrão
<IconButton icon="edit" onClick={handleEdit} />

// Botão de deletar (danger)
<IconButton 
  icon="delete" 
  variant="danger" 
  size="lg"
  onClick={handleDelete}
/>

// Botão de confirmação (success)
<IconButton 
  icon="check" 
  variant="success" 
  shape="rounded"
/>

// Botão ghost (transparente)
<IconButton 
  icon="close" 
  variant="ghost" 
  size="sm"
  onClick={onClose}
/>
```

---

### Card

Container estilizado para agrupar conteúdo.

**Props:**
- `variant`: 'flat' | 'elevated' | 'outlined' | 'gradient' (padrão: 'elevated')
- `padding`: 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' (padrão: 'lg')
- `rounded`: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' (padrão: '3xl')

**Exemplos:**

```tsx
import { Card } from '@shared/ui';

// Card padrão (elevated)
<Card>
  <h3>Título</h3>
  <p>Conteúdo do card</p>
</Card>

// Card com borda (outlined)
<Card variant="outlined" padding="md" rounded="xl">
  Conteúdo aqui
</Card>

// Card com gradiente (dark mode)
<Card variant="gradient" padding="xl">
  Conteúdo especial
</Card>

// Card sem padding
<Card padding="none" rounded="2xl">
  <img src="..." alt="Imagem" />
</Card>
```

---

### CategorySelector

Seletor horizontal de categorias com scroll.

**Props:**
- `categories`: CategorySelectorOption[] (array com { id, name, icon, color })
- `selected`: string (ID da categoria selecionada)
- `onSelect`: (id: string) => void
- `allowAdd`: boolean (mostra botão de adicionar)
- `onAddNew`: () => void
- `addLabel`: string (label do botão adicionar)

**Exemplos:**

```tsx
import { CategorySelector } from '@shared/ui';

// Uso básico
<CategorySelector
  categories={categories.filter(c => c.type === 'EXPENSE')}
  selected={categoryId}
  onSelect={setCategoryId}
/>

// Com botão de adicionar
<CategorySelector
  categories={categories}
  selected={selected}
  onSelect={handleSelect}
  allowAdd
  onAddNew={() => setModalOpen(true)}
  addLabel="Nova Categoria"
/>
```

---

## 🟡 Média Prioridade

### SegmentedControl

Controle segmentado tipo tabs/switch para múltiplas opções.

**Props:**
- `options`: SegmentedControlOption[] (array com { value, label, disabled })
- `value`: string (valor selecionado)
- `onChange`: (value: string) => void
- `variant`: 'default' | 'dark' | 'primary' (padrão: 'default')
- `size`: 'sm' | 'md' | 'lg' (padrão: 'md')
- `fullWidth`: boolean

**Exemplos:**

```tsx
import { SegmentedControl } from '@shared/ui';

// Tipo de transação
<SegmentedControl
  options={[
    { value: 'EXPENSE', label: 'Despesa' },
    { value: 'INCOME', label: 'Receita' },
    { value: 'TRANSFER', label: 'Transferência' },
  ]}
  value={type}
  onChange={setType}
  variant="dark"
/>

// Filtro de período
<SegmentedControl
  options={[
    { value: 'day', label: 'Dia' },
    { value: 'week', label: 'Semana' },
    { value: 'month', label: 'Mês' },
    { value: 'year', label: 'Ano' },
  ]}
  value={period}
  onChange={setPeriod}
  size="sm"
  fullWidth
/>

// Com opção desabilitada
<SegmentedControl
  options={[
    { value: 'all', label: 'Todas' },
    { value: 'pending', label: 'Pendentes', disabled: true },
    { value: 'completed', label: 'Concluídas' },
  ]}
  value={filter}
  onChange={setFilter}
  variant="primary"
/>
```

---

### Avatar

Componente de avatar com imagem, inicial ou ícone.

**Props:**
- `src`: string (URL da imagem)
- `alt`: string
- `initial`: string (nome para gerar iniciais)
- `size`: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' (padrão: 'md')
- `color`: string (classe Tailwind de cor)
- `shape`: 'circle' | 'rounded' | 'square' (padrão: 'circle')
- `badge`: ReactNode (badge sobreposto)
- `fallbackIcon`: string (ícone fallback)

**Exemplos:**

```tsx
import { Avatar, Badge } from '@shared/ui';

// Com imagem
<Avatar src={user.avatar} alt={user.name} size="lg" />

// Com iniciais
<Avatar initial="Tadeu Silva" color="bg-blue-500" />

// Com ícone fallback
<Avatar fallbackIcon="person" color="bg-slate-400" />

// Com badge
<Avatar 
  src={user.avatar} 
  size="xl"
  badge={<Badge variant="success" dot />}
/>

// Formato arredondado
<Avatar 
  initial="TS" 
  shape="rounded" 
  color="bg-purple-500"
  size="2xl"
/>
```

---

### StatCard

Card de estatística com valor, label e ícone.

**Props:**
- `label`: string
- `value`: string | number
- `icon`: string (opcional)
- `trend`: string (opcional, ex: "+12%")
- `variant`: 'default' | 'success' | 'danger' | 'warning' | 'info' | 'primary'
- `size`: 'sm' | 'md' | 'lg' (padrão: 'md')

**Exemplos:**

```tsx
import { StatCard } from '@shared/ui';

// Card de receitas
<StatCard
  label="Receitas"
  value="R$ 5.000"
  icon="trending_up"
  trend="+12%"
  variant="success"
/>

// Card de despesas
<StatCard
  label="Despesas"
  value="R$ 3.200"
  icon="trending_down"
  trend="-5%"
  variant="danger"
  size="lg"
/>

// Card simples
<StatCard
  label="Saldo Total"
  value="R$ 12.450"
  variant="primary"
/>

// Card pequeno
<StatCard
  label="Transações"
  value="247"
  icon="receipt"
  size="sm"
/>
```

---

### IconSelect

Grid de seleção de ícones.

**Props:**
- `icons`: string[] (array de nomes de ícones)
- `selected`: string
- `onChange`: (icon: string) => void
- `columns`: 4 | 5 | 6 | 8 (padrão: 6)
- `size`: 'sm' | 'md' | 'lg' (padrão: 'md')
- `color`: string (cor do selecionado)

**Exemplos:**

```tsx
import { IconSelect } from '@shared/ui';

const CATEGORY_ICONS = [
  'restaurant', 'home', 'directions_car', 'shopping_bag',
  'medical_services', 'school', 'work', 'savings'
];

// Grid de ícones
<IconSelect
  icons={CATEGORY_ICONS}
  selected={selectedIcon}
  onChange={setSelectedIcon}
  columns={6}
/>

// Grid customizado
<IconSelect
  icons={AVAILABLE_ICONS}
  selected={icon}
  onChange={setIcon}
  columns={8}
  size="sm"
  color="bg-emerald-600"
/>
```

---

## 🟢 Baixa Prioridade

### Badge

Indicador pequeno de status/contagem.

**Props:**
- `variant`: 'default' | 'primary' | 'success' | 'danger' | 'warning' | 'info'
- `size`: 'xs' | 'sm' | 'md' | 'lg' (padrão: 'sm')
- `dot`: boolean (apenas ponto, sem texto)

**Exemplos:**

```tsx
import { Badge } from '@shared/ui';

// Badge de texto
<Badge variant="danger">Pendente</Badge>
<Badge variant="success">Pago</Badge>
<Badge variant="warning" size="xs">Atrasado</Badge>

// Badge dot (apenas indicador)
<Badge variant="success" dot />
<Badge variant="danger" dot size="lg" />

// Com ícone
<div className="flex items-center gap-2">
  <span>Notificações</span>
  <Badge variant="danger">3</Badge>
</div>
```

---

### DateNavigator

Navegador de datas com botões prev/next.

**Props:**
- `date`: Date
- `onChange`: (date: Date) => void
- `format`: 'full' | 'short' | 'month-year' (padrão: 'full')
- `variant`: 'default' | 'minimal' (padrão: 'default')

**Exemplos:**

```tsx
import { DateNavigator } from '@shared/ui';

// Navegador padrão
<DateNavigator 
  date={selectedDate} 
  onChange={setSelectedDate}
/>

// Formato mês/ano
<DateNavigator 
  date={date} 
  onChange={setDate}
  format="month-year"
/>

// Versão minimal (sem card)
<DateNavigator 
  date={date} 
  onChange={setDate}
  variant="minimal"
  format="short"
/>
```

---

### EmptyState

Estado vazio com ícone, título e ação.

**Props:**
- `icon`: string
- `title`: string
- `description`: string (opcional)
- `action`: ReactNode (opcional)
- `size`: 'sm' | 'md' | 'lg' (padrão: 'md')

**Exemplos:**

```tsx
import { EmptyState, Button } from '@shared/ui';

// Estado vazio simples
<EmptyState
  icon="inbox"
  title="Nenhum item encontrado"
  description="Não há transações neste período"
/>

// Com botão de ação
<EmptyState
  icon="flag"
  title="Nenhuma meta criada"
  description="Comece criando seu primeiro objetivo financeiro"
  action={
    <Button onClick={handleCreate}>
      Criar Meta
    </Button>
  }
/>

// Tamanho pequeno
<EmptyState
  icon="search"
  title="Sem resultados"
  description="Tente outros termos"
  size="sm"
/>
```

---

## 💡 Dicas de Uso

### Combinando Componentes

```tsx
// Card com StatCards
<Card variant="outlined" padding="md">
  <div className="grid grid-cols-3 gap-4">
    <StatCard label="Receitas" value="R$ 5k" variant="success" size="sm" />
    <StatCard label="Despesas" value="R$ 3k" variant="danger" size="sm" />
    <StatCard label="Saldo" value="R$ 2k" variant="primary" size="sm" />
  </div>
</Card>

// Header com Avatar e Badge
<div className="flex items-center gap-3">
  <Avatar 
    src={user.avatar} 
    size="lg"
    badge={<Badge variant="success" dot />}
  />
  <div>
    <h3>{user.name}</h3>
    <Badge variant="primary">Admin</Badge>
  </div>
</div>

// Filtros com SegmentedControl e DateNavigator
<div className="flex gap-4">
  <SegmentedControl
    options={filterOptions}
    value={filter}
    onChange={setFilter}
  />
  <DateNavigator 
    date={date} 
    onChange={setDate}
    variant="minimal"
  />
</div>
```

---

## 🎨 Personalização

Todos os componentes aceitam `className` para personalização adicional:

```tsx
<IconButton 
  icon="star" 
  className="ring-2 ring-yellow-400"
/>

<Card 
  className="hover:shadow-2xl transition-shadow duration-300"
>
  Conteúdo
</Card>

<Badge 
  className="animate-pulse"
>
  Novo
</Badge>
```

---

## ♿ Acessibilidade

Os componentes incluem suporte de acessibilidade:

- **IconButton**: `aria-label` automático
- **Switch**: Suporte a teclado (Enter/Space)
- **SegmentedControl**: Estados `disabled`
- **DateNavigator**: Labels para navegação
- **EmptyState**: Estrutura semântica correta

---

## 📝 Notas

1. Todos os componentes suportam **dark mode** nativamente
2. Use **TypeScript** para autocompletar props
3. Componentes são **tree-shakeable** (apenas o usado é incluído)
4. Estilos seguem o **design system** do Tailwind

---

**Última atualização:** 13/12/2025
