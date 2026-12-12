import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";
import IncomePage from "./IncomePage";
import { useIncomeEntries } from "../features/income/useIncomeEntries";
import { useFinancialAccounts } from "../features/accounts/useFinancialAccounts";

vi.mock("../features/income/useIncomeEntries", () => ({ useIncomeEntries: vi.fn() }));
vi.mock("../features/accounts/useFinancialAccounts", () => ({ useFinancialAccounts: vi.fn() }));

it("shows deposits across months for the selected account and preserves the account on edit", async () => {
  const user = userEvent.setup();
  const bank = { id: "a", name: "Chequing", institution: "Example Bank", last_four: "1234" };
  const updateEntry = vi.fn().mockResolvedValue(true);
  const entries = [
    { id: "one", source: "First deposit", amount: 200, received_on: "2025-07-04", receiving_account_id: bank.id, receiving_account: bank },
    { id: "two", source: "Second deposit", amount: 150, received_on: "2025-08-01", receiving_account_id: bank.id, receiving_account: bank },
    { id: "three", source: "Unassigned deposit", amount: 50, received_on: "2025-08-01", receiving_account_id: null },
  ];
  useIncomeEntries.mockReturnValue({ entries, updateEntry });
  useFinancialAccounts.mockReturnValue({ accounts: [bank] });
  render(
    <MemoryRouter initialEntries={["/income?account=a"]}>
      <IncomePage user={{ id: "owner" }} />
    </MemoryRouter>,
  );
  const row = screen.getByRole("row", { name: /First deposit/ });
  expect(screen.getByRole("row", { name: /Second deposit/ })).toBeInTheDocument();
  expect(screen.queryByText("Unassigned deposit")).not.toBeInTheDocument();
  await user.click(within(row).getByRole("button", { name: "Edit" }));
  expect(screen.getByLabelText("Receiving account", { exact: true })).toHaveValue(bank.id);
  await user.click(screen.getByRole("button", { name: "Save changes" }));
  expect(updateEntry).toHaveBeenCalledWith("one", expect.objectContaining({ receivingAccountId: bank.id }));
  await user.selectOptions(screen.getByLabelText("Filter by receiving account"), "");
  expect(screen.getByRole("row", { name: /Unassigned deposit/ })).toHaveTextContent("Unassigned");
});
