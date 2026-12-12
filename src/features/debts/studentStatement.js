// Amounts owing are the two lender-reported amounts, including outstanding interest.
export function statementPlanningRate(loan) {
  const federal = Number(loan.federal_owing);
  const provincial = Number(loan.provincial_owing);
  const total = federal + provincial;
  if (!total) return 0;
  return (federal * Number(loan.federal_apr) + provincial * Number(loan.provincial_apr)) / total;
}

export function outstandingStatementInterest(loan, events) {
  if (!loan.statement_on) return 0;
  const subsequentInterest = events
    .filter(event => event.paid_date > loan.statement_on)
    .reduce((sum, event) => sum + Number(event.interest_paid ?? 0), 0);
  return Math.max(0, Number(loan.statement_interest_due) - subsequentInterest);
}
