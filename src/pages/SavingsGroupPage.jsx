import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import { money, todayUtcDateString } from "../utils/format";

function newEntry() {
  return { id: crypto.randomUUID(), transferred_on: todayUtcDateString(), direction: "contribution",
    member: "", amount: "", account_label: "" };
}

async function loadEntries(userId) {
  const entries = [];
  const pageSize = 500;
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase.from("savings_group_entries")
      .select("id,transferred_on,direction,member,amount,account_label").eq("user_id", userId)
      .order("transferred_on", { ascending: false }).order("id")
      .range(offset, offset + pageSize - 1);
    if (error) throw error;
    entries.push(...data);
    if (data.length < pageSize) return entries;
  }
}

export default function SavingsGroupPage({ user }) {
  const [entries, setEntries] = useState(null);
  const [revision, setRevision] = useState(0);
  const [form, setForm] = useState(newEntry);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let active = true;
    loadEntries(user.id).then(rows => {
      if (active) { setEntries(rows); setLoadError(""); }
    }).catch(err => { if (active) setLoadError(err.message); });
    return () => { active = false; };
  }, [user.id, revision]);

  function field(name) {
    return { value: form[name], onChange: event => setForm({ ...form, [name]: event.target.value }) };
  }

  function reset() {
    setForm(newEntry());
    setEditing(false);
    setError("");
  }

  async function save(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const row = { ...form, member: form.member.trim(), account_label: form.account_label.trim(),
        amount: Number(form.amount), user_id: user.id };
      const { error: writeError } = await supabase.from("savings_group_entries").upsert(row);
      if (writeError) throw writeError;
      reset();
      setRevision(value => value + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function total(direction) {
    return entries.filter(row => row.direction === direction)
      .reduce((sum, row) => sum + Math.round(Number(row.amount) * 100), 0) / 100;
  }

  return <div className="page-stack">
    <section className="panel">
      <h2>Savings group</h2>
      <p>Track monthly contributions you send and payouts you receive.</p>
      {entries && <p>Contributions sent <strong>{money(total("contribution"))}</strong>
        {" · "}Payouts received <strong>{money(total("payout"))}</strong></p>}
    </section>
    <section className="panel">
      <h3>{editing ? "Edit transfer" : "Add transfer"}</h3>
      <form className="expense-form" onSubmit={save}>
        <label>Date<input type="date" required {...field("transferred_on")} /></label>
        <label>Transfer type<select {...field("direction")}>
          <option value="contribution">Contribution sent</option><option value="payout">Payout received</option>
        </select></label>
        <label>Group member<input required maxLength={160} {...field("member")} /></label>
        <label>Amount (CAD)<input type="number" required min="0.01" max="9999999999.99" step="0.01" {...field("amount")} /></label>
        <label>Account (optional)<input maxLength={160} {...field("account_label")} /></label>
        <div className="form-actions"><button disabled={busy} type="submit">{editing ? "Save changes" : "Add transfer"}</button>
          {editing && <button disabled={busy} type="button" onClick={reset}>Cancel</button>}</div>
      </form>
      {error && <p role="alert">{error}</p>}
    </section>
    <section className="panel">
      <h3>Transfer history</h3>
      {loadError && <p role="alert">{loadError} <button onClick={() => setRevision(value => value + 1)}>Retry</button></p>}
      {!entries && !loadError && <p>Loading transfers…</p>}
      {entries?.length === 0 && <p>No transfers recorded yet.</p>}
      {Boolean(entries?.length) && <div className="table-wrap"><table className="data-table">
        <thead><tr>{["Date", "Transfer type", "Group member", "Account", "Amount", "Actions"].map(label => <th key={label}>{label}</th>)}</tr></thead>
        <tbody>{entries.map(row => <tr key={row.id}>
          <td>{row.transferred_on}</td><td>{row.direction === "contribution" ? "Contribution sent" : "Payout received"}</td>
          <td>{row.member}</td><td>{row.account_label}</td><td>{money(row.amount)}</td>
          <td><button disabled={busy} onClick={() => { setForm(row); setEditing(true); setError(""); }}>Edit</button></td>
        </tr>)}</tbody>
      </table></div>}
    </section>
  </div>;
}
