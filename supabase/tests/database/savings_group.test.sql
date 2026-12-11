begin;

select plan(6);
insert into auth.users (id) values
  ('11111111-0000-4000-8000-000000000001'),
  ('11111111-0000-4000-8000-000000000002');

set local role authenticated;
set local request.jwt.claim.sub = '11111111-0000-4000-8000-000000000001';
insert into public.savings_group_entries
  (user_id, transferred_on, direction, member, amount)
values (auth.uid(), current_date, 'contribution', 'Member', 50);
select is((select count(*) from public.savings_group_entries), 1::bigint, 'owner can read their transfer');
update public.savings_group_entries set amount = 60 where user_id = auth.uid();
select is((select amount from public.savings_group_entries), 60::numeric, 'owner can correct their transfer');

set local request.jwt.claim.sub = '11111111-0000-4000-8000-000000000002';
select is((select count(*) from public.savings_group_entries), 0::bigint, 'another member cannot read the transfer');
with changed as (update public.savings_group_entries set member='Other' returning id)
select is(count(*), 0::bigint, 'another member cannot change the transfer') from changed;
select throws_ok($$
  insert into public.savings_group_entries(user_id, transferred_on, direction, member, amount)
  values ('11111111-0000-4000-8000-000000000001', current_date, 'payout', 'Member', 100)
$$, '42501', null, 'cannot add a transfer for another owner');
select throws_ok($$
  insert into public.savings_group_entries(user_id, transferred_on, direction, member, amount)
  values (auth.uid(), current_date, 'payout', 'Member', -50)
$$, '23514', null, 'transfer direction and magnitude stay consistent');

select * from finish();
rollback;
