import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useFinancialAccounts } from "../features/accounts/useFinancialAccounts";
import { financialAccountLabel } from "../features/accounts/financialAccounts";
import { useIncomeEntries } from "../features/income/useIncomeEntries";
import { money, todayUtcDateString } from "../utils/format";
import PageTaskBar from "../components/PageTaskBar";

function receivingAccountLabel(account) {
  return [account.institution, financialAccountLabel(account)].filter(Boolean).join(" · ");
}

function emptyForm() {
  return {
    source: "",
    amount: "",
    receivedOn: todayUtcDateString(),
    receivingAccountId: "",
    notes: "",
  };
}

export default function IncomePage({ user }) {
  const incomeData = useIncomeEntries(user);
  const accountData = useFinancialAccounts(user);
  const [params, setParams] = useSearchParams();
  const accountFilter = params.get("account") ?? "";
  const month = params.get("month") ?? (accountFilter ? "" : todayUtcDateString().slice(0, 7));
  const accountOptions = useMemo(() => {
    const options = new Map(accountData.accounts.map((account) => [account.id, account]));
    for (const { receiving_account: account } of incomeData.entries) {
      if (account && !options.has(account.id)) options.set(account.id, account);
    }
    return [...options.values()];
  }, [accountData.accounts, incomeData.entries]);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const visibleEntries = useMemo(
    () =>
      incomeData.entries.filter(
        (entry) => (!month || String(entry.received_on).slice(0, 7) === month)
          && (!accountFilter || entry.receiving_account_id === accountFilter),
      ),
    [incomeData.entries, month, accountFilter],
  );
  const total = visibleEntries.reduce((sum, entry) => sum + Number(entry.amount), 0);

  function updateFilter(key, value) {
    const next = new URLSearchParams(params);
    next.set("month", month);
    next.set(key, value);
    setParams(next, { replace: true });
  }

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    const saved = editingId
      ? await incomeData.updateEntry(editingId, form)
      : await incomeData.createEntry(form);
    if (saved) reset();
  }

  function edit(entry) {
    setEditingId(entry.id);
    setForm({
      source: entry.source,
      amount: String(entry.amount),
      receivedOn: entry.received_on,
      receivingAccountId: entry.receiving_account_id ?? "",
      notes: entry.notes ?? "",
    });
  }

  function reset() {
    setEditingId(null);
    setForm(emptyForm());
  }

  return (
    <div className="page-stack">
      <PageTaskBar
        title="Income"
        tasks={[
          { target: "income-overview", label: "Overview", action: "View total" },
          { target: "income-form", label: "Income entry", action: "Add · edit" },
          { target: "income-activity", label: "Income history", action: "View · edit · delete" },
        ]}
      />
      <section className="panel" id="income-overview">
        <div className="section-heading">
          <div>
            <h2>Income</h2>
            <p>Record take-home income available for expenses and debt.</p>
          </div>
          <label>
            Filter by receiving account
            <select value={accountFilter} onChange={(event) => updateFilter("account", event.target.value)}>
              <option value="">All accounts</option>
              {accountOptions.map((account) => (
                <option key={account.id} value={account.id}>{receivingAccountLabel(account)}</option>
              ))}
            </select>
          </label>
          <label>
            Month
            <input
              type="month"
              value={month}
              onChange={(event) => updateFilter("month", event.target.value)}
            />
          </label>
        </div>
        <div className="metric-card metric-card--paid">
          <div className="metric-card__label">{month ? "Income this month" : "Income across all months"}</div>
          <div className="metric-card__value">{money(total)}</div>
        </div>
      </section>

      <section className="panel" id="income-form">
        <h3>{editingId ? "Edit income" : "Add income"}</h3>
        <form className="expense-form" onSubmit={submit}>
          <label>
            Source
            <input
              value={form.source}
              onChange={(event) => update("source", event.target.value)}
              required
            />
          </label>
          <label>
            Amount
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={form.amount}
              onChange={(event) => update("amount", event.target.value)}
              required
            />
          </label>
          <label>
            Received date
            <input
              type="date"
              value={form.receivedOn}
              onChange={(event) => update("receivedOn", event.target.value)}
              required
            />
          </label>
          <label>
            Receiving account
            <select
              value={form.receivingAccountId}
              onChange={(event) => update("receivingAccountId", event.target.value)}
            >
              <option value="">Unassigned</option>
              {accountOptions.filter((account) => !account.deleted_at || account.id === form.receivingAccountId).map((account) => (
                <option key={account.id} value={account.id}>{receivingAccountLabel(account)}</option>
              ))}
            </select>
          </label>
          <label className="expense-form__notes">
            Notes
            <textarea
              value={form.notes}
              onChange={(event) => update("notes", event.target.value)}
            />
          </label>
          <div className="form-actions">
            <button type="submit" disabled={incomeData.loading}>
              {editingId ? "Save changes" : "Add income"}
            </button>
            {editingId && (
              <button type="button" onClick={reset}>Cancel</button>
            )}
          </div>
        </form>
        {accountData.error && <div role="alert">{accountData.error}</div>}
        {incomeData.error && (
          <div className="auth-status auth-status--error" role="alert">
            {incomeData.error}
          </div>
        )}
      </section>

      <section className="panel" id="income-activity">
        <h3>{month ? "Monthly income" : "Income history"}</h3>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th className="data-table__head">Date</th>
                <th className="data-table__head">Source</th>
                <th className="data-table__head">Receiving account</th>
                <th className="data-table__head">Amount</th>
                <th className="data-table__head">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleEntries.map((entry) => (
                <tr key={entry.id}>
                  <td>{entry.received_on}</td>
                  <td>{entry.source}</td>
                  <td>{entry.receiving_account ? receivingAccountLabel(entry.receiving_account) : "Unassigned"}</td>
                  <td>{money(Number(entry.amount))}</td>
                  <td>
                    <div className="row-actions">
                      <button type="button" onClick={() => edit(entry)}>Edit</button>
                      <button
                        type="button"
                        disabled={incomeData.loading}
                        onClick={() => incomeData.deleteEntry(entry.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!visibleEntries.length && (
                <tr>
                  <td colSpan="5" className="data-table__empty">
                    No income matches these filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
