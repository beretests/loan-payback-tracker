import { useState } from "react";
import { money } from "../utils/format";

export default function StudentStatementForm({ debt, onSave, busy }) {
  const [editing, setEditing] = useState(false);
  const fields = [
    ["statement_on", "Statement date", "date"],
    ["federal_owing", "Canada amount owing", "number"],
    ["federal_apr", "Canada rate (%)", "rate"],
    ["provincial_owing", debt.provincial_name + " amount owing", "number"],
    ["provincial_apr", debt.provincial_name + " rate (%)", "rate"],
    ["statement_interest_due", "Outstanding interest included in amounts owing", "number"],
    ["statement_remaining_months", "Estimated remaining months", "integer"],
  ];

  async function submit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const values = Object.fromEntries(fields.map(([name, , type]) => {
      const value = data.get(name);
      if (type === "date") return [name, value];
      return [name, type === "rate" ? Number(value) / 100 : Number(value)];
    }));
    if (await onSave(debt, values)) setEditing(false);
  }

  return <div>
    <p>Statement on {debt.statement_on}. Canada {money(debt.federal_owing)} at {Number((debt.federal_apr * 100).toFixed(4))}%.
      {" "}{debt.provincial_name} {money(debt.provincial_owing)} at {Number((debt.provincial_apr * 100).toFixed(4))}%.</p>
    {editing ? <form className="interest-form" onSubmit={submit}>
      {fields.map(([name, label, type]) => <label key={name}>{label}
        <input name={name} type={type === "date" ? "date" : "number"} required
          min={type === "date" ? debt.statement_on : 0} max={type === "rate" ? 100 : undefined}
          step={type === "integer" ? 1 : type === "rate" ? "0.0001" : "0.01"}
          defaultValue={type === "rate" ? Number((debt[name] * 100).toFixed(4)) : debt[name]} />
      </label>)}
      <button disabled={busy}>Save statement</button>
      <button disabled={busy} type="button" onClick={() => setEditing(false)}>Cancel</button>
    </form> : <button onClick={() => setEditing(true)}>Update statement</button>}
  </div>;
}
