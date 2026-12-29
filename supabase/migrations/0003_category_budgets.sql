-- Effective-dated monthly category budget snapshots

create table if not exists public.category_budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  effective_month text not null check (effective_month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, effective_month)
);

create index if not exists category_budgets_user_id_effective_month_idx
  on public.category_budgets (user_id, effective_month desc);

create trigger set_category_budgets_updated_at
  before update on public.category_budgets
  for each row
  execute function public.set_updated_at();

create table if not exists public.category_budget_items (
  id uuid primary key default gen_random_uuid(),
  budget_id uuid not null references public.category_budgets(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  limit_cents integer not null default 0 check (limit_cents >= 0),
  unique (budget_id, category_id)
);

create index if not exists category_budget_items_budget_id_idx
  on public.category_budget_items (budget_id);

-- Row-Level Security
alter table public.category_budgets enable row level security;
alter table public.category_budget_items enable row level security;

create policy "category_budgets_select_own"
  on public.category_budgets for select
  using (auth.uid() = user_id);

create policy "category_budgets_insert_own"
  on public.category_budgets for insert
  with check (auth.uid() = user_id);

create policy "category_budgets_update_own"
  on public.category_budgets for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "category_budgets_delete_own"
  on public.category_budgets for delete
  using (auth.uid() = user_id);

create policy "category_budget_items_select_own"
  on public.category_budget_items for select
  using (
    exists (
      select 1
      from public.category_budgets b
      where b.id = budget_id
        and b.user_id = auth.uid()
    )
  );

create policy "category_budget_items_insert_own"
  on public.category_budget_items for insert
  with check (
    exists (
      select 1
      from public.category_budgets b
      where b.id = budget_id
        and b.user_id = auth.uid()
    )
  );

create policy "category_budget_items_update_own"
  on public.category_budget_items for update
  using (
    exists (
      select 1
      from public.category_budgets b
      where b.id = budget_id
        and b.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.category_budgets b
      where b.id = budget_id
        and b.user_id = auth.uid()
    )
  );

create policy "category_budget_items_delete_own"
  on public.category_budget_items for delete
  using (
    exists (
      select 1
      from public.category_budgets b
      where b.id = budget_id
        and b.user_id = auth.uid()
    )
  );
