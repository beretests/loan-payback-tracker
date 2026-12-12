alter table public.income_entries
  add column receiving_account_id uuid,
  add constraint income_receiving_account_owner_fk
    foreign key (receiving_account_id, user_id)
    references public.financial_accounts (id, user_id);

create index income_entries_user_account_date_idx
  on public.income_entries (user_id, receiving_account_id, received_on desc)
  where deleted_at is null and receiving_account_id is not null;
