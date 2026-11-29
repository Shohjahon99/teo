import type {
  Financials,
  LoanScheduleRow,
  PlanInput,
  YearRow,
} from "./types";

const DEPRECIATION_YEARS = 10;

function round(value: number, digits = 2): number {
  const f = Math.pow(10, digits);
  return Math.round(value * f) / f;
}

/**
 * Annuitet to'lov: imtiyozli davrda faqat foiz, keyin teng annuitet to'lovlar.
 */
export function buildLoanSchedule(
  principal: number,
  annualRatePercent: number,
  termMonths: number,
  graceMonths: number
): { schedule: LoanScheduleRow[]; monthlyPayment: number } {
  if (principal <= 0 || termMonths <= 0) {
    return { schedule: [], monthlyPayment: 0 };
  }

  const r = annualRatePercent / 100 / 12;
  const grace = Math.min(Math.max(graceMonths, 0), termMonths - 1);
  const amortMonths = termMonths - grace;

  const monthlyPayment =
    r === 0
      ? principal / amortMonths
      : (principal * r) / (1 - Math.pow(1 + r, -amortMonths));

  const schedule: LoanScheduleRow[] = [];
  let balance = principal;

  for (let month = 1; month <= termMonths; month++) {
    const interest = balance * r;
    const inGrace = month <= grace;
    let payment = inGrace ? interest : monthlyPayment;
    let principalPart = inGrace ? 0 : payment - interest;

    // oxirgi to'lovda qoldiqni yopish (yumaloqlash xatosini tuzatish)
    if (!inGrace && principalPart > balance) {
      principalPart = balance;
      payment = principalPart + interest;
    }

    const closing = balance - principalPart;
    schedule.push({
      month,
      openingBalance: round(balance),
      payment: round(payment),
      interest: round(interest),
      principal: round(principalPart),
      closingBalance: round(Math.max(closing, 0)),
    });
    balance = closing;
  }

  return { schedule, monthlyPayment: round(monthlyPayment) };
}

function npvOf(rate: number, cashFlows: number[]): number {
  return cashFlows.reduce(
    (acc, cf, i) => acc + cf / Math.pow(1 + rate, i),
    0
  );
}

/**
 * IRR — bisection usuli. cashFlows[0] manfiy (investitsiya) bo'lishi kutiladi.
 * Yechim topilmasa null qaytaradi.
 */
export function calculateIrr(cashFlows: number[]): number | null {
  if (cashFlows.length < 2) return null;
  const hasPositive = cashFlows.some((cf) => cf > 0);
  const hasNegative = cashFlows.some((cf) => cf < 0);
  if (!hasPositive || !hasNegative) return null;

  let low = -0.9999;
  let high = 10;
  let fLow = npvOf(low, cashFlows);
  let fHigh = npvOf(high, cashFlows);
  if (fLow * fHigh > 0) return null;

  for (let i = 0; i < 200; i++) {
    const mid = (low + high) / 2;
    const fMid = npvOf(mid, cashFlows);
    if (Math.abs(fMid) < 1e-7) return mid;
    if (fLow * fMid < 0) {
      high = mid;
      fHigh = fMid;
    } else {
      low = mid;
      fLow = fMid;
    }
  }
  return (low + high) / 2;
}

function paybackFrom(cashFlows: number[]): number | null {
  let cumulative = 0;
  for (let i = 0; i < cashFlows.length; i++) {
    const prev = cumulative;
    cumulative += cashFlows[i];
    if (cumulative >= 0 && i > 0) {
      const needed = -prev;
      const fraction = cashFlows[i] === 0 ? 0 : needed / cashFlows[i];
      return round(i - 1 + fraction, 2);
    }
  }
  return null;
}

export function calculateFinancials(input: PlanInput): Financials {
  const investmentItems = input.investmentItems.filter(
    (item) => item.name.trim() !== "" || item.amount > 0
  );
  const totalInvestment = investmentItems.reduce(
    (sum, item) => sum + (item.amount || 0),
    0
  );

  const { schedule, monthlyPayment } = buildLoanSchedule(
    input.loanAmount,
    input.interestRate,
    input.loanTermMonths,
    input.gracePeriodMonths
  );
  const totalInterest = round(
    schedule.reduce((sum, row) => sum + row.interest, 0)
  );

  const yearsCount = Math.max(input.projectionYears, 1);

  const loanScheduleByYear = Array.from({ length: yearsCount }, (_, idx) => {
    const year = idx + 1;
    const rows = schedule.filter(
      (row) => row.month > idx * 12 && row.month <= (idx + 1) * 12
    );
    const interest = round(rows.reduce((s, r) => s + r.interest, 0));
    const principalPart = round(rows.reduce((s, r) => s + r.principal, 0));
    return {
      year,
      interest,
      principal: principalPart,
      total: round(interest + principalPart),
    };
  });

  const annualDepreciation = round(totalInvestment / DEPRECIATION_YEARS);
  const growth = input.revenueGrowthRate / 100;
  const payrollPerYear =
    input.newEmployees * input.averageSalary * 12;

  const years: YearRow[] = [];
  for (let i = 0; i < yearsCount; i++) {
    const year = i + 1;
    const factor = Math.pow(1 + growth, i);
    const volume = round(input.annualVolume * factor, 0);
    const revenue = round(volume * input.unitPrice);
    const variableCosts = round(volume * input.variableCostPerUnit);
    const fixedCosts = round(input.annualFixedCosts);
    const payrollCosts = round(payrollPerYear);
    const depreciation = annualDepreciation;
    const ebit = round(
      revenue - variableCosts - fixedCosts - payrollCosts - depreciation
    );
    const loanYear = loanScheduleByYear[i];
    const interest = loanYear ? loanYear.interest : 0;
    const principalRepaid = loanYear ? loanYear.principal : 0;
    const profitBeforeTax = round(ebit - interest);
    const tax = round(Math.max(profitBeforeTax, 0) * (input.taxRate / 100));
    const netProfit = round(profitBeforeTax - tax);
    // Loyiha erkin pul oqimi (moliyalashtirishgacha): soliqdan keyingi operatsion oqim
    const freeCashFlow = round(
      ebit - Math.max(ebit, 0) * (input.taxRate / 100) + depreciation
    );
    const debtService = round(interest + principalRepaid);
    const cashAvailableForDebt = round(netProfit + depreciation + interest);
    const dscr =
      debtService > 0 ? round(cashAvailableForDebt / debtService, 2) : null;

    years.push({
      year,
      volume,
      revenue,
      variableCosts,
      fixedCosts,
      payrollCosts,
      depreciation,
      ebit,
      interest,
      profitBeforeTax,
      tax,
      netProfit,
      principalRepaid,
      freeCashFlow,
      debtService,
      dscr,
    });
  }

  const projectCashFlows = [-totalInvestment, ...years.map((y) => y.freeCashFlow)];
  const discount = input.discountRate / 100;
  const npv = round(npvOf(discount, projectCashFlows));
  const irrRaw = calculateIrr(projectCashFlows);
  const irr = irrRaw === null ? null : round(irrRaw * 100, 2);

  const paybackPeriodYears = paybackFrom(projectCashFlows);
  const discountedFlows = projectCashFlows.map(
    (cf, i) => cf / Math.pow(1 + discount, i)
  );
  const discountedPaybackYears = paybackFrom(discountedFlows);

  const pvOfInflows = years.reduce(
    (acc, y, i) => acc + y.freeCashFlow / Math.pow(1 + discount, i + 1),
    0
  );
  const profitabilityIndex =
    totalInvestment > 0 ? round(pvOfInflows / totalInvestment, 2) : null;

  const contributionPerUnit = input.unitPrice - input.variableCostPerUnit;
  const totalFixed =
    input.annualFixedCosts + payrollPerYear + annualDepreciation;
  const breakEvenUnits =
    contributionPerUnit > 0 ? round(totalFixed / contributionPerUnit, 0) : null;
  const breakEvenRevenue =
    breakEvenUnits === null ? null : round(breakEvenUnits * input.unitPrice);

  const dscrValues = years
    .map((y) => y.dscr)
    .filter((v): v is number => v !== null);
  const averageDscr =
    dscrValues.length > 0
      ? round(dscrValues.reduce((a, b) => a + b, 0) / dscrValues.length, 2)
      : null;
  const minDscr = dscrValues.length > 0 ? Math.min(...dscrValues) : null;

  return {
    totalInvestment: round(totalInvestment),
    investmentItems,
    ownFunds: round(input.ownFunds),
    loanAmount: round(input.loanAmount),
    monthlyPayment,
    totalInterest,
    loanSchedule: schedule,
    loanScheduleByYear,
    years,
    npv,
    irr,
    paybackPeriodYears,
    discountedPaybackYears,
    breakEvenUnits,
    breakEvenRevenue,
    averageDscr,
    minDscr,
    profitabilityIndex,
    jobsCreated: input.newEmployees,
  };
}
