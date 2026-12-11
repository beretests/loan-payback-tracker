import { useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import AppHeader from "../components/AppHeader";
import HomePage from "../pages/HomePage";
import CreateLoanPage from "../pages/CreateLoanPage";
import RecordPaymentPage from "../pages/RecordPaymentPage";
import SchedulePage from "../pages/SchedulePage";
import HistoryForecastPage from "../pages/HistoryForecastPage";
import NotFoundPage from "../pages/NotFoundPage";
import ExpensesPage from "../pages/ExpensesPage";
import SavingsGroupPage from "../pages/SavingsGroupPage";
import IncomePage from "../pages/IncomePage";
import { useCashFlow } from "../features/income/useCashFlow";
import DebtDashboardPage from "../pages/DebtDashboardPage";
import { useMonthlyOwing } from "../features/dashboard/useMonthlyOwing";
import { useCreateLoan } from "../features/loans/useCreateLoan";
import { useLoanCalculations } from "../features/loans/useLoanCalculations";
import { useLoanData } from "../features/loans/useLoanData";
import { usePayments } from "../features/payments/usePayments";
import AppNavigation from "./AppNavigation";
import { useFinanceRealtime } from "../features/realtime/FinanceRealtimeContext";

export default function AuthenticatedApp({ user, onSignOut }) {
  const { connectionState } = useFinanceRealtime();
  const [historyTab, setHistoryTab] = useState("actual");
  const loans = useLoanData(user);
  const monthly = useMonthlyOwing(user, loans.loans);
  const cashFlow = useCashFlow(user, monthly.month);
  const createLoan = useCreateLoan({
    user,
    refreshLoans: loans.refreshLoans,
    selectLoan: loans.setSelectedLoanId,
    setLoading: loans.setLoading,
    setAppError: loans.setAppError,
  });
  const payments = usePayments({
    user,
    loans: loans.loans,
    selectedLoanId: loans.selectedLoanId,
    refreshLoans: loans.refreshLoans,
    loadLoanData: loans.loadLoanData,
    setLoading: loans.setLoading,
    setAppError: loans.setAppError,
  });
  const calculations = useLoanCalculations({
    loan: loans.loan,
    ratePeriods: loans.ratePeriods,
    scheduled: loans.scheduled,
    events: loans.events,
    charges: loans.charges,
    assistancePeriods: loans.assistancePeriods,
  });

  const loanContextProps = {
    loans: loans.loans,
    selectedLoanId: loans.selectedLoanId,
    loan: loans.loan,
    ratePeriods: loans.ratePeriods,
    scheduled: loans.scheduled,
    events: loans.events,
    charges: loans.charges,
    assistancePeriods: loans.assistancePeriods,
    onSelectLoan: loans.setSelectedLoanId,
    currentUserId: user.id,
    shareEmail: loans.shareEmail,
    shareLoading: loans.shareLoading,
    shareError: loans.shareError,
    onShareEmailChange: loans.setShareEmail,
    onAddShare: loans.addLoanShare,
  };

  return (
    <div className="app-shell">
      <AppHeader
        title="Debt Payback and Expense Tracker"
        userEmail={user.email}
        connectionState={connectionState}
        onSignOut={onSignOut}
      />

      {loans.appError && (
        <div style={{ marginTop: 12, color: "crimson" }}>{loans.appError}</div>
      )}
      {loans.loading && (
        <div style={{ marginTop: 12, color: "#555" }}>Loading...</div>
      )}

      <AppNavigation />

      <Routes>
        <Route
          path="/"
          element={
            <HomePage
              user={user}
              monthlyOwingMonth={monthly.month}
              monthlyOwingRows={monthly.rows}
              monthlyOwingTotalScheduled={monthly.totalScheduled}
              monthlyOwingTotalPaid={monthly.totalPaid}
              monthlyOwingLoading={monthly.loading}
              monthlyOwingError={monthly.error}
              cashFlow={cashFlow}
              onMonthChange={monthly.setMonth}
            />
          }
        />
        <Route
          path="/expenses"
          element={<ExpensesPage user={user} />}
        />
        <Route path="/savings-group" element={<SavingsGroupPage key={user.id} user={user} />} />
        <Route path="/income" element={<IncomePage user={user} />} />
        <Route path="/debts" element={<DebtDashboardPage user={user} />} />
        <Route
          path="/create"
          element={
            <CreateLoanPage
              newName={createLoan.newName}
              newPrincipal={createLoan.newPrincipal}
              newStartDate={createLoan.newStartDate}
              newAmortMonths={createLoan.newAmortMonths}
              newDayCount={createLoan.newDayCount}
              newRateType={createLoan.newRateType}
              newAnnualRatePct={createLoan.newAnnualRatePct}
              newPrimePct={createLoan.newPrimePct}
              newPrimeSpreadPct={createLoan.newPrimeSpreadPct}
              newIsPromotional={createLoan.newIsPromotional}
              newPromoEndsOn={createLoan.newPromoEndsOn}
              newPostPromoRatePct={createLoan.newPostPromoRatePct}
              newMonthlyOverride={createLoan.newMonthlyOverride}
              computedNewMonthly={createLoan.computedNewMonthly}
              newLoanRateDecimal={createLoan.newLoanRateDecimal}
              newDebtType={createLoan.newDebtType}
              newMinimumPayment={createLoan.newMinimumPayment}
              newCreditLimit={createLoan.newCreditLimit}
              newDueDay={createLoan.newDueDay}
              onNameChange={createLoan.setNewName}
              onPrincipalChange={createLoan.setNewPrincipal}
              onStartDateChange={createLoan.setNewStartDate}
              onAmortMonthsChange={createLoan.setNewAmortMonths}
              onDayCountChange={createLoan.setNewDayCount}
              onRateTypeChange={createLoan.setNewRateType}
              onAnnualRatePctChange={createLoan.setNewAnnualRatePct}
              onPrimePctChange={createLoan.setNewPrimePct}
              onPrimeSpreadPctChange={createLoan.setNewPrimeSpreadPct}
              onIsPromotionalChange={createLoan.setNewIsPromotional}
              onPromoEndsOnChange={createLoan.setNewPromoEndsOn}
              onPostPromoRatePctChange={createLoan.setNewPostPromoRatePct}
              onMonthlyOverrideChange={createLoan.setNewMonthlyOverride}
              onDebtTypeChange={createLoan.setNewDebtType}
              onMinimumPaymentChange={createLoan.setNewMinimumPayment}
              onCreditLimitChange={createLoan.setNewCreditLimit}
              onDueDayChange={createLoan.setNewDueDay}
              onCreateLoan={createLoan.createLoan}
            />
          }
        />
        <Route
          path="/record"
          element={
            <RecordPaymentPage
              {...loanContextProps}
              payDate={payments.payDate}
              payAmount={payments.payAmount}
              payKind={payments.payKind}
              payNote={payments.payNote}
              onPayDateChange={payments.setPayDate}
              onPayAmountChange={payments.setPayAmount}
              onPayKindChange={payments.setPayKind}
              onPayNoteChange={payments.setPayNote}
              onAddPayment={payments.addPaymentEvent}
              paymentLoading={loans.loading}
              onAddLumpSumPayment={payments.addLumpSumPayment}
            />
          }
        />
        <Route
          path="/schedule"
          element={
            <SchedulePage
              {...loanContextProps}
              scheduledWithStatus={calculations.scheduledWithStatus}
              paidCount={calculations.paidCount}
              partialCount={calculations.partialCount}
              missedCount={calculations.missedCount}
              notRequiredCount={calculations.notRequiredCount}
            />
          }
        />
        <Route
          path="/history"
          element={
            <HistoryForecastPage
              {...loanContextProps}
              tab={historyTab}
              onTabChange={setHistoryTab}
              actualSchedule={calculations.actualSchedule}
              forecastSchedule={calculations.forecastSchedule}
              onExportCSV={calculations.exportActualScheduleCSV}
              onDeleteEvent={payments.deletePaymentEvent}
            />
          }
        />
        <Route path="/reset-password" element={<Navigate to="/" replace />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </div>
  );
}
