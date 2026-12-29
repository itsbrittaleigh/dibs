-- Add transaction types (expense/income), immutable buckets, default categories, and user bucket allocations

-- 1. Helper to seed the 20 default categories for a user
create or replace function public.seed_default_categories(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.categories (user_id, name)
  select p_user_id, v.name
  from (
    values
      ('Cell phone service'),
      ('Charitable donation'),
      ('Debt'),
      ('Entertainment'),
      ('Groceries'),
      ('Health and fitness'),
      ('Insurance'),
      ('Internet service'),
      ('Investing'),
      ('Miscellaneous'),
      ('Pet care'),
      ('Rent/mortgage'),
      ('Restaurants'),
      ('Saving'),
      ('School'),
      ('Stuff I wanted'),
      ('Television'),
      ('Transportation'),
      ('Travel'),
      ('Utilities')
  ) as v(name)
  on conflict (user_id, lower(trim(name))) do nothing;
end;
$$;

-- Seed default categories for all existing users
do $$
declare
  u record;
begin
  for u in select id from auth.users loop
    perform public.seed_default_categories(u.id);
  end loop;
end;
$$;

-- Trigger to seed default categories for newly created users
create or replace function public.handle_new_user_categories()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.seed_default_categories(new.id);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_seed_categories on auth.users;
create trigger on_auth_user_created_seed_categories
  after insert on auth.users
  for each row
  execute function public.handle_new_user_categories();

-- 2. Extend public.expenses with type and bucket
alter table public.expenses
  add column if not exists type text not null default 'expense'
    check (type in ('expense', 'income')),
  add column if not exists bucket text null
    check (bucket in ('needs', 'fun', 'future_you'));

-- Backfill existing expense rows so they satisfy the new constraint
update public.expenses e
set
  bucket = coalesce(e.bucket, 'needs'),
  category_id = coalesce(
    e.category_id,
    (
      select c.id
      from public.categories c
      where c.user_id = e.user_id
        and lower(trim(c.name)) = 'miscellaneous'
      limit 1
    )
  )
where e.type = 'expense'
  and (e.bucket is null or e.category_id is null);

-- Enforce bucket and category_id for expenses (optional for income)
alter table public.expenses
  drop constraint if exists expenses_expense_requires_bucket_and_category;
alter table public.expenses
  add constraint expenses_expense_requires_bucket_and_category
  check (type = 'income' or (bucket is not null and category_id is not null));

-- Prevent deleting categories that are referenced by existing transactions
alter table public.expenses
  drop constraint if exists expenses_category_id_fkey;
alter table public.expenses
  add constraint expenses_category_id_fkey
  foreign key (category_id)
  references public.categories(id)
  on delete restrict;

-- 3. Per-user bucket allocations (global targets summing to 100%)
create table if not exists public.bucket_allocations (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  needs_pct integer not null default 50 check (needs_pct >= 0),
  fun_pct integer not null default 30 check (fun_pct >= 0),
  future_you_pct integer not null default 20 check (future_you_pct >= 0),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint bucket_allocations_sum_100 check (needs_pct + fun_pct + future_you_pct = 100)
);

create trigger set_bucket_allocations_updated_at
  before update on public.bucket_allocations
  for each row
  execute function public.set_updated_at();

alter table public.bucket_allocations enable row level security;

create policy "bucket_allocations_select_own"
  on public.bucket_allocations for select
  using (auth.uid() = user_id);

create policy "bucket_allocations_insert_own"
  on public.bucket_allocations for insert
  with check (auth.uid() = user_id);

create policy "bucket_allocations_update_own"
  on public.bucket_allocations for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "bucket_allocations_delete_own"
  on public.bucket_allocations for delete
  using (auth.uid() = user_id);
