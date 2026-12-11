begin;
select plan(6);
insert into auth.users (id, email)
values ('370f9a45-d13f-48c8-93ac-22c869582afb', 'refund-test@example.com');

set local role authenticated;
select set_config('request.jwt.claim.sub', '370f9a45-d13f-48c8-93ac-22c869582afb', true);
select is((select count(*) from public.get_expense_categories()), 8::bigint,
  'new accounts receive all eight defaults');
select is((select count(*) from public.get_expense_categories()
           where name in ('Electronics', 'Health and Fitness')), 2::bigint,
  'loading categories again returns one copy of each new category');

insert into public.expenses (user_id, category_id, description, expense_type, amount, spent_on)
select auth.uid(), c.id, t.kind, t.kind, t.amount, current_date
from public.expense_categories c
cross join (values ('ordinary', 10.00), ('refund', -3.00)) as t(kind, amount)
where c.name = 'Electronics';
select is((select sum(amount) from public.expenses where user_id = auth.uid()), 7.00,
  'a refund offsets spending in its category');

select throws_ok($$update public.expenses set amount = -1 where expense_type = 'ordinary'$$,
  '23514', null, 'ordinary purchases must be positive');
select throws_ok($$update public.expenses set amount = 1 where expense_type = 'refund'$$,
  '23514', null, 'refunds must be negative');
select throws_ok($$update public.expenses set amount = 0 where expense_type = 'refund'$$,
  '23514', null, 'zero-value refunds are rejected');
select * from finish();
rollback;
