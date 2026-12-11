alter table public.expenses
  drop constraint expenses_amount_check,
  drop constraint expenses_expense_type_check,
  add constraint expenses_amount_by_type_check check (
    (expense_type = 'ordinary' and amount > 0)
    or (expense_type = 'refund' and amount < 0 and installment_id is null)
  );

-- Seed all defaults for a new account and add the two new defaults to existing accounts.
create function public.get_expense_categories()
returns setof public.expense_categories
language plpgsql
security invoker
set search_path = ''
as $$
declare
  owner_id uuid := auth.uid();
begin
  insert into public.expense_categories (user_id, name, color, is_default)
  select owner_id, d.name, d.color, true
  from (values
    ('Housing', '#2563eb'),
    ('Groceries', '#16a34a'),
    ('Transportation', '#ea580c'),
    ('Children', '#9333ea'),
    ('Subscriptions', '#0891b2'),
    ('Discretionary', '#db2777'),
    ('Electronics', '#475569'),
    ('Health and Fitness', '#0f766e')
  ) as d(name, color)
  where (d.name in ('Electronics', 'Health and Fitness') or not exists (
    select 1 from public.expense_categories
    where user_id = owner_id and deleted_at is null
  ))
  and not exists (
    select 1 from public.expense_categories c
    where c.user_id = owner_id and lower(c.name) = lower(d.name) and c.deleted_at is null
  )
  on conflict do nothing;

  return query select c.* from public.expense_categories c
    where c.user_id = owner_id and c.deleted_at is null
    order by c.name;
end;
$$;

revoke all on function public.get_expense_categories() from public, anon;
grant execute on function public.get_expense_categories() to authenticated;
