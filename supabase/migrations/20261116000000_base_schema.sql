-- Schema base do UniFinan, derivado de src/shared/api/databaseService.ts e src/shared/types.
-- Deve rodar ANTES de 20261117000000_transactions_extra_columns.sql.
-- Ids sao gerados pelo app (crypto.randomUUID). transactions.category_id e text sem FK:
-- o app usa ids fixos ('bill', 'pay', 'adj', 'c1'...) alem de uuids de categorias do usuario.

create table public.accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  type text not null check (type in ('CHECKING','SAVINGS','INVESTMENT','CASH')),
  balance numeric(14,2) not null default 0,
  bank_provider text,
  open_finance_status text check (open_finance_status in ('ACTIVE','INACTIVE','SYNCING')),
  created_at timestamptz not null default now()
);

create table public.credit_cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  limit_amount numeric(14,2) not null default 0,
  closing_day smallint not null check (closing_day between 1 and 31),
  due_day smallint not null check (due_day between 1 and 31),
  color text,
  linked_account_id uuid,
  created_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade, -- null = categoria padrao
  name text not null,
  icon text,
  type text not null check (type in ('EXPENSE','INCOME')),
  color text,
  budget_limit numeric(14,2),
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  target_amount numeric(14,2) not null default 0,
  current_amount numeric(14,2) not null default 0,
  monthly_contribution numeric(14,2) not null default 0,
  deadline timestamptz,
  icon text,
  created_at timestamptz not null default now()
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  description text not null,
  amount numeric(14,2) not null,
  date timestamptz not null,
  type text not null check (type in ('EXPENSE','INCOME','TRANSFER')),
  status text not null default 'PENDING' check (status in ('PENDING','COMPLETED')),
  category_id text,
  account_id uuid,
  credit_card_id uuid,
  is_recurring boolean,
  frequency text check (frequency in ('DAILY','WEEKLY','MONTHLY','YEARLY')),
  installment_current integer,
  installment_total integer,
  goal_id uuid,
  created_at timestamptz not null default now()
);

create index on public.accounts (user_id);
create index on public.credit_cards (user_id);
create index on public.categories (user_id);
create index on public.goals (user_id);
create index on public.transactions (user_id, date);

-- RLS: cada usuario so enxerga e altera as proprias linhas.
alter table public.accounts enable row level security;
alter table public.credit_cards enable row level security;
alter table public.categories enable row level security;
alter table public.goals enable row level security;
alter table public.transactions enable row level security;

create policy accounts_own on public.accounts for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy credit_cards_own on public.credit_cards for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy goals_own on public.goals for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy transactions_own on public.transactions for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Categorias: le as proprias e as padrao; so escreve as proprias (nunca padrao).
create policy categories_select on public.categories for select to authenticated
  using (is_default or user_id = (select auth.uid()));
create policy categories_insert on public.categories for insert to authenticated
  with check (user_id = (select auth.uid()) and not is_default);
create policy categories_update on public.categories for update to authenticated
  using (user_id = (select auth.uid()) and not is_default)
  with check (user_id = (select auth.uid()) and not is_default);
create policy categories_delete on public.categories for delete to authenticated
  using (user_id = (select auth.uid()) and not is_default);
