begin;
select plan(4);
select has_column('public','payment_events','interest_paid','stores the actual interest allocation');
select has_column('public','loans','federal_apr','stores the federal rate');
select has_column('public','loans','provincial_apr','stores the provincial rate');
select col_is_null('public','loans','amort_months','permits an open-ended line of credit');
select * from finish();
rollback;
