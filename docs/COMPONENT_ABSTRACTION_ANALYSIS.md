# Análise de Componentes Reutilizáveis - UniFinan

## ✅ Componentes Já Implementados

### Switch
**Localização:** `src/shared/ui/Switch.tsx`
**Uso:** Switches/toggles em todo o app
**Ocorrências substituídas:**
- TransactionForm.tsx (status de transação e modo de recorrência)
- ManagementViews.tsx (tema, visibilidade de saldo, alertas)

---

## 🎯 Componentes Recomendados para Abstração

### 1. **IconButton** (Alta prioridade)
**Padrão identificado:** Botão circular com ícone centralizado
**Ocorrências:** 20+ em todo o projeto
**Exemplo atual:**
```tsx
<div className="w-10 h-10 rounded-full flex items-center justify-center bg-slate-100 text-slate-800">
  <Icon name="edit" size={20} />
</div>
```

**Proposta:**
```tsx
<IconButton 
  icon="edit" 
  size="md" 
  variant="secondary" 
  onClick={handleEdit}
/>
```

**Benefícios:**
- Reduz código duplicado
- Padroniza tamanhos (sm: 8, md: 10, lg: 12, xl: 14, 2xl: 16)
- Centraliza estilos de hover, active, disabled
- Facilita manutenção de cores e temas

---

### 2. **Avatar** (Média prioridade)
**Padrão identificado:** Círculo com inicial ou imagem
**Ocorrências:** Widgets, cards de bancos, perfil de usuário
**Exemplo atual:**
```tsx
<div className="w-12 h-12 rounded-full flex items-center justify-center font-bold text-xl shadow-sm bg-blue-500 text-white">
  B
</div>
```

**Proposta:**
```tsx
<Avatar 
  initial="B" 
  color="bg-blue-500" 
  size="md"
  src={user?.avatar} 
/>
```

---

### 3. **CategorySelector** (Alta prioridade)
**Padrão identificado:** Scroller horizontal de categorias com ícones
**Ocorrências:** TransactionForm, ManagementViews (edição de categorias)
**Exemplo atual (40+ linhas):**
```tsx
<div className="flex gap-4 overflow-x-auto pb-4 -mx-2 px-2 no-scrollbar snap-x">
  {categories.map(cat => (
    <button className="flex flex-col items-center gap-2 min-w-[72px]">
      <div className="w-14 h-14 rounded-2xl...">
        <Icon name={cat.icon} />
      </div>
      <span>{cat.name}</span>
    </button>
  ))}
</div>
```

**Proposta:**
```tsx
<CategorySelector 
  categories={categories}
  selected={categoryId}
  onSelect={setCategoryId}
  type={type}
  allowAdd
  onAddNew={() => setModalOpen(true)}
/>
```

**Benefícios:**
- Elimina 40+ linhas por uso
- Centraliza lógica de seleção
- Padroniza comportamento em todo app
- Fácil adicionar filtros e busca

---

### 4. **SegmentedControl** (Média prioridade)
**Padrão identificado:** Botões de alternância em grupo (como tabs)
**Ocorrências:** TransactionForm (tipo), filtros, reports
**Exemplo atual:**
```tsx
<div className="flex bg-black/20 p-1 rounded-xl">
  {options.map(opt => (
    <button 
      className={`px-4 py-1.5 rounded-lg ${selected === opt ? 'bg-white' : ''}`}
    >
      {opt}
    </button>
  ))}
</div>
```

**Proposta:**
```tsx
<SegmentedControl 
  options={['EXPENSE', 'INCOME', 'TRANSFER']}
  labels={['Despesa', 'Receita', 'Transf.']}
  selected={type}
  onChange={setType}
  variant="dark"
/>
```

---

### 5. **Card** (Alta prioridade)
**Padrão identificado:** Container com padding, border-radius, shadow
**Ocorrências:** Dashboard, Settings, Forms (50+)
**Exemplo atual:**
```tsx
<div className="bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-xl border border-slate-100 dark:border-slate-800">
  {children}
</div>
```

**Proposta:**
```tsx
<Card variant="elevated" padding="lg">
  {children}
</Card>

// Variantes: flat, elevated, outlined
// Padding: sm, md, lg, xl
```

---

### 6. **EmptyState** (Baixa prioridade)
**Padrão identificado:** Estado vazio com ícone e mensagem
**Ocorrências:** Goals, Accounts, Transactions
**Exemplo atual:**
```tsx
<div className="text-center py-12 flex flex-col items-center">
  <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
    <Icon name="inbox" />
  </div>
  <p>Nenhum item encontrado</p>
</div>
```

**Proposta:**
```tsx
<EmptyState 
  icon="inbox"
  title="Nenhuma meta criada"
  description="Comece criando sua primeira meta"
  action={<Button onClick={onCreate}>Criar Meta</Button>}
/>
```

---

### 7. **StatCard** (Média prioridade)
**Padrão identificado:** Card de estatística com valor e label
**Ocorrências:** Dashboard, Reports, BalanceCard
**Exemplo atual:**
```tsx
<div className="bg-emerald-50 p-3 rounded-2xl">
  <p className="text-xs text-emerald-600">Receitas</p>
  <p className="font-bold text-2xl text-emerald-700">R$ 5.000</p>
</div>
```

**Proposta:**
```tsx
<StatCard 
  label="Receitas"
  value="R$ 5.000"
  icon="trending_up"
  trend="+12%"
  variant="success"
/>
```

---

### 8. **Badge** (Baixa prioridade)
**Padrão identificado:** Indicador pequeno (status, contagem)
**Ocorrências:** Notifications, Pending transactions
**Exemplo atual:**
```tsx
<span className="px-2 py-1 bg-red-100 text-red-600 rounded-full text-xs font-bold">
  Pendente
</span>
```

**Proposta:**
```tsx
<Badge variant="danger" size="sm">Pendente</Badge>
<Badge variant="success" dot />
```

---

### 9. **DateNavigator** (Baixa prioridade)
**Padrão identificado:** Seletor de mês/ano com setas
**Ocorrências:** Dashboard, Reports (2x)
**Exemplo atual:**
```tsx
<div className="flex items-center justify-between">
  <button onClick={prevMonth}><Icon name="chevron_left" /></button>
  <span>{monthName} {year}</span>
  <button onClick={nextMonth}><Icon name="chevron_right" /></button>
</div>
```

**Proposta:**
```tsx
<DateNavigator 
  date={selectedDate}
  onChange={setSelectedDate}
  format="MMMM yyyy"
/>
```

---

### 10. **IconSelect** (Média prioridade)
**Padrão identificado:** Grid de seleção de ícones
**Ocorrências:** Category creation/edit, Account type selection
**Exemplo atual (30+ linhas):**
```tsx
<div className="grid grid-cols-6 gap-2">
  {ICONS.map(icon => (
    <button 
      className={`p-3 rounded-lg ${selected === icon ? 'bg-primary' : ''}`}
    >
      <Icon name={icon} />
    </button>
  ))}
</div>
```

**Proposta:**
```tsx
<IconSelect 
  icons={AVAILABLE_ICONS}
  selected={icon}
  onChange={setIcon}
  columns={6}
/>
```

---

## 📊 Priorização por Impacto

### 🔴 **Alta Prioridade** (implementar primeiro)
1. **IconButton** - 20+ ocorrências, economia de ~10 linhas cada
2. **CategorySelector** - 3 ocorrências, economia de ~40 linhas cada
3. **Card** - 50+ ocorrências, padronização crítica

### 🟡 **Média Prioridade**
4. **SegmentedControl** - 8+ ocorrências
5. **Avatar** - 10+ ocorrências
6. **StatCard** - 15+ ocorrências
7. **IconSelect** - 4 ocorrências

### 🟢 **Baixa Prioridade**
8. **Badge** - 5+ ocorrências
9. **DateNavigator** - 2 ocorrências
10. **EmptyState** - 4 ocorrências

---

## 💡 Benefícios da Implementação

### Imediatos:
- ✅ Redução de 30-40% de código duplicado
- ✅ Manutenção centralizada de estilos
- ✅ Consistência visual em todo o app

### Longo Prazo:
- ✅ Facilita mudanças de design system
- ✅ Onboarding mais rápido de novos devs
- ✅ Testes unitários centralizados
- ✅ Acessibilidade padronizada (ARIA)
- ✅ Performance (memoization centralizada)

---

## 🛠️ Próximos Passos Recomendados

1. Criar **IconButton.tsx** (maior impacto imediato)
2. Criar **Card.tsx** (padroniza estrutura)
3. Criar **CategorySelector.tsx** (elimina complexidade)
4. Refatorar gradualmente os componentes existentes
5. Criar Storybook para documentação visual

---

## 📝 Notas Técnicas

- Todos os componentes devem suportar **dark mode**
- Usar **TypeScript** com interfaces bem definidas
- Implementar **acessibilidade** (ARIA, keyboard navigation)
- Manter **consistência** com design tokens existentes
- Adicionar **testes** para componentes críticos
