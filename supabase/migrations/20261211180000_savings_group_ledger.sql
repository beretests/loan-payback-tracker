create table public.savings_group_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  transferred_on date not null,
  direction text not null check (direction in ('contribution', 'payout')),
  amount numeric(12,2) not null check (amount > 0 and amount <> 'NaN'::numeric),
  member text not null check (length(trim(member)) between 1 and 160),
  account_label text not null default '' check (length(account_label) <= 160)
);
create index savings_group_owner_date on public.savings_group_entries(user_id, transferred_on desc, id);
alter table public.savings_group_entries enable row level security;
revoke all on public.savings_group_entries from public, anon, authenticated;
grant select, insert, update on public.savings_group_entries to authenticated;
create policy savings_read on public.savings_group_entries for select to authenticated
  using (user_id = (select auth.uid()));
create policy savings_add on public.savings_group_entries for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy savings_edit on public.savings_group_entries for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
