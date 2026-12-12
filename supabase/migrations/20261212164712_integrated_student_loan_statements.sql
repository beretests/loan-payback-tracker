alter table public.payment_events add column interest_paid numeric(14,2)
  check (interest_paid between 0 and amount);
alter table public.debt_charges drop constraint debt_charges_charge_type_check,
  add constraint debt_charges_charge_type_check check (charge_type in ('interest','fee','advance'));
alter table public.loans alter column amort_months drop not null,
  add constraint amortization_for_term_debt check (amort_months is not null or debt_type='line_of_credit'),
  add column statement_on date,
  add column federal_owing numeric(14,2),
  add column provincial_owing numeric(14,2),
  add column federal_apr numeric,
  add column provincial_apr numeric,
  add column provincial_name text,
  add column statement_interest_due numeric(14,2),
  add column statement_remaining_months integer,
  add constraint student_statement_complete check (
    num_nonnulls(statement_on,federal_owing,provincial_owing,federal_apr,provincial_apr,provincial_name,statement_interest_due,statement_remaining_months)=0
    or (debt_type='student_loan'
      and num_nonnulls(statement_on,federal_owing,provincial_owing,federal_apr,provincial_apr,provincial_name,statement_interest_due,statement_remaining_months)=8
      and statement_on >= start_date and length(trim(provincial_name)) between 1 and 80
      and federal_owing >= 0 and provincial_owing >= 0 and statement_remaining_months >= 0
      and federal_apr between 0 and 1 and provincial_apr between 0 and 1
      and statement_interest_due between 0 and federal_owing + provincial_owing)
  );
