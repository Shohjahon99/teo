import type {
  AssetCategory,
  Financials,
  GraceInterest,
  LoanScheduleRow,
  MonthRow,
  OtherCostItem,
  RepaymentMethod,
  PlanInput,
  YearRow,
} from "./types";

/** QQS stavkasi (O'zbekiston, 2023-yildan). */
export const VAT_RATE = 12;

/**
 * Yillik amortizatsiya stavkalari aktiv turi bo'yicha (bank TEO shablonidagi
 * qiymatlar). Aylanma mablag' amortizatsiya qilinmaydi.
 */
export const DEPRECIATION_RATES: Record<AssetCategory, number> = {
  building: 5,
  equipment: 15,
  other: 20,
  working: 0,
};

/**
 * "Boshqa xarajatlar" me'yorlari — bank TEO shablonidagi standart foizlar.
 * `base` qaysi summadan hisoblanishini bildiradi.
 */
export const COST_NORMS: {
  key: string;
  base: "equipment" | "building" | "other" | "revenue" | "loan";
  ratePercent: number;
}[] = [
  { key: "spareParts", base: "equipment", ratePercent: 0.6 },
  { key: "equipmentRepair", base: "equipment", ratePercent: 0.5 },
  { key: "buildingRepair", base: "building", ratePercent: 2 },
  { key: "otherAssetRepair", base: "other", ratePercent: 0.5 },
  { key: "bankCommission", base: "revenue", ratePercent: 0.03 },
  { key: "unforeseen", base: "revenue", ratePercent: 0.1 },
  { key: "insurance", base: "loan", ratePercent: 0.04 },
  { key: "marketing", base: "revenue", ratePercent: 0.5 },
];

function categoryOf(item: { category?: AssetCategory }): AssetCategory {
  return item.category ?? "equipment";
}

function round(value: number, digits = 2): number {
  const f = Math.pow(10, digits);
  return Math.round(value * f) / f;
}

/**
 * Kredit jadvali.
 * - Imtiyozli davrda asosiy qarz to'lanmaydi; foiz yo har oy to'lanadi
 *   ("pay"), yo qarzga qo'shiladi ("capitalize" — u holda to'lov 0, `principal`
 *   manfiy bo'ladi, ya'ni qarz o'sadi).
 * - Keyin annuitet (teng to'lov) yoki differensial (asosiy qarz teng ulushda,
 *   foiz qoldiqqa) usulida qaytariladi.
 * `monthlyPayment` — imtiyozdan keyingi birinchi to'lov (differensialda eng kattasi).
 */
export function buildLoanSchedule(
  principal: number,
  annualRatePercent: number,
  termMonths: number,
  graceMonths: number,
  method: RepaymentMethod = "annuity",
  graceInterest: GraceInterest = "pay"
): {
  schedule: LoanScheduleRow[];
  monthlyPayment: number;
  capitalizedInterest: number;
} {
  if (principal <= 0 || termMonths <= 0) {
    return { schedule: [], monthlyPayment: 0, capitalizedInterest: 0 };
  }

  const r = annualRatePercent / 100 / 12;
  const grace = Math.min(Math.max(graceMonths, 0), termMonths - 1);
  const amortMonths = termMonths - grace;

  const schedule: LoanScheduleRow[] = [];
  let balance = principal;
  let capitalizedInterest = 0;
  let annuity = 0;
  let equalPrincipal = 0;
  let monthlyPayment = 0;

  for (let month = 1; month <= termMonths; month++) {
    const interest = balance * r;
    const inGrace = month <= grace;
    let payment: number;
    let principalPart: number;

    if (inGrace) {
      if (graceInterest === "capitalize") {
        payment = 0;
        principalPart = -interest;
        capitalizedInterest += interest;
      } else {
        payment = interest;
        principalPart = 0;
      }
    } else {
      if (month === grace + 1) {
        // Amortizatsiya imtiyozdan keyingi qoldiqdan hisoblanadi.
        annuity =
          r === 0
            ? balance / amortMonths
            : (balance * r) / (1 - Math.pow(1 + r, -amortMonths));
        equalPrincipal = balance / amortMonths;
      }
      if (method === "differentiated") {
        principalPart = equalPrincipal;
        payment = principalPart + interest;
      } else {
        payment = annuity;
        principalPart = payment - interest;
      }
      // oxirgi to'lovda qoldiqni yopish (yumaloqlash xatosini tuzatish)
      if (principalPart > balance || month === termMonths) {
        principalPart = balance;
        payment = principalPart + interest;
      }
      if (month === grace + 1) monthlyPayment = payment;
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

  return {
    schedule,
    monthlyPayment: round(monthlyPayment),
    capitalizedInterest: round(capitalizedInterest),
  };
}

/** Mavsumiylik ulushlari (yig'indisi 1). Noto'g'ri bo'lsa — teng taqsimot. */
export function seasonShares(seasonality: number[] | undefined): number[] {
  const values = Array.from({ length: 12 }, (_, i) =>
    Math.max(Number(seasonality?.[i]) || 0, 0)
  );
  const total = values.reduce((a, b) => a + b, 0);
  return total > 0
    ? values.map((v) => v / total)
    : Array.from({ length: 12 }, () => 1 / 12);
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

  const repaymentMethod = input.repaymentMethod ?? "annuity";
  const graceInterest = input.graceInterest ?? "pay";
  const { schedule, monthlyPayment, capitalizedInterest } = buildLoanSchedule(
    input.loanAmount,
    input.interestRate,
    input.loanTermMonths,
    input.gracePeriodMonths,
    repaymentMethod,
    graceInterest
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
    // Haqiqatda to'langan pul (kapitallashtirilgan foiz to'lanmaydi).
    const paid = round(rows.reduce((s, r) => s + r.payment, 0));
    return {
      year,
      interest,
      principal: principalPart,
      total: paid,
    };
  });

  const growth = input.revenueGrowthRate / 100;
  const payrollPerYear =
    input.newEmployees * input.averageSalary * 12;
  const socialTaxPerYear = payrollPerYear * ((input.socialTaxRate ?? 0) / 100);

  // Soliq rejimi. Umumiy rejimda korxona QQS to'lovchisi: tushumdagi QQS
  // byudjetga o'tadi, xarajatlardagi QQS esa hisobga olinadi — shuning uchun
  // narx QQS bilan kiritilgan bo'lsa, tushum va xom ashyo/energiya QQSsiz olinadi.
  const regime = input.taxRegime ?? "general";
  const vatExcluded = regime === "general" && (input.pricesIncludeVat ?? false);
  const netOfVat = (value: number) =>
    vatExcluded ? value / (1 + VAT_RATE / 100) : value;
  const profitTaxRate = regime === "general" ? input.taxRate / 100 : 0;
  const turnoverTaxRate =
    regime === "turnover" ? (input.turnoverTaxRate ?? 0) / 100 : 0;
  // Qat'iy soliq — tushumga bog'liq emas, har oy bir xil summa.
  const fixedTaxPerYear =
    regime === "fixed" ? Math.max(input.fixedTaxMonthly ?? 0, 0) * 12 : 0;

  // Aktivlar turi bo'yicha
  const assetBase: Record<AssetCategory, number> = {
    building: 0,
    equipment: 0,
    other: 0,
    working: 0,
  };
  for (const item of investmentItems) {
    assetBase[categoryOf(item)] += item.amount || 0;
  }
  // Amortizatsiya — har bir modda o'z stavkasi bilan, qoldiq qiymatdan oshmasdan.
  const bookValues = investmentItems.map((item) => ({
    category: categoryOf(item),
    remaining: item.amount || 0,
    annual:
      ((item.amount || 0) * DEPRECIATION_RATES[categoryOf(item)]) / 100,
  }));

  const energyBase =
    (input.electricityKwh ?? 0) * (input.electricityPrice ?? 0) +
    (input.waterM3 ?? 0) * (input.waterPrice ?? 0) +
    (input.gasM3 ?? 0) * (input.gasPrice ?? 0);

  const normsFor = (revenue: number): OtherCostItem[] =>
    input.applyCostNorms
      ? COST_NORMS.map((norm) => {
          const base =
            norm.base === "revenue"
              ? revenue
              : norm.base === "loan"
                ? input.loanAmount
                : assetBase[norm.base];
          return {
            key: norm.key,
            base: round(base),
            ratePercent: norm.ratePercent,
            amount: round((base * norm.ratePercent) / 100),
          };
        }).filter((item) => item.amount > 0)
      : [];

  let otherCostItems: OtherCostItem[] = [];
  const years: YearRow[] = [];
  for (let i = 0; i < yearsCount; i++) {
    const year = i + 1;
    const factor = Math.pow(1 + growth, i);
    const volume = round(input.annualVolume * factor, 0);
    const grossRevenue = volume * input.unitPrice;
    const revenue = round(netOfVat(grossRevenue));
    const variableCosts = round(netOfVat(volume * input.variableCostPerUnit));
    const energyCosts = round(netOfVat(energyBase * factor));
    const fixedCosts = round(input.annualFixedCosts);
    const payrollCosts = round(payrollPerYear);
    const socialTax = round(socialTaxPerYear);
    const norms = normsFor(revenue);
    if (i === 0) otherCostItems = norms;
    const otherCosts = round(norms.reduce((s, item) => s + item.amount, 0));

    // Mol-mulk solig'i — bino va inshootlarning yil boshidagi qoldiq qiymatidan.
    const buildingValue = bookValues
      .filter((b) => b.category === "building")
      .reduce((s, b) => s + b.remaining, 0);
    const propertyTax = round(
      (buildingValue * (input.propertyTaxRate ?? 0)) / 100
    );
    const turnoverTax = round(grossRevenue * turnoverTaxRate);
    const fixedTax = round(fixedTaxPerYear);

    let depreciationSum = 0;
    for (const b of bookValues) {
      const amount = Math.min(b.annual, b.remaining);
      b.remaining -= amount;
      depreciationSum += amount;
    }
    const depreciation = round(depreciationSum);

    const ebit = round(
      revenue -
        variableCosts -
        energyCosts -
        fixedCosts -
        payrollCosts -
        socialTax -
        otherCosts -
        propertyTax -
        turnoverTax -
        fixedTax -
        depreciation
    );
    const loanYear = loanScheduleByYear[i];
    const interest = loanYear ? loanYear.interest : 0;
    const principalRepaid = loanYear ? loanYear.principal : 0;
    const profitBeforeTax = round(ebit - interest);
    const tax = round(Math.max(profitBeforeTax, 0) * profitTaxRate);
    const netProfit = round(profitBeforeTax - tax);
    // Loyiha erkin pul oqimi (moliyalashtirishgacha): soliqdan keyingi operatsion oqim
    const freeCashFlow = round(
      ebit - Math.max(ebit, 0) * profitTaxRate + depreciation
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
      energyCosts,
      socialTax,
      otherCosts,
      propertyTax,
      turnoverTax,
      fixedTax,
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

  // 1-yil oylik pul oqimi. Sotuv va unga bog'liq xarajatlar (xom ashyo, energiya,
  // aylanma soliq) mavsumiylik bo'yicha, qolgan xarajatlar teng taqsimlanadi.
  // Boshlang'ich pul — investitsiyadagi aylanma mablag'.
  const monthlyCashFlow: MonthRow[] = [];
  if (years[0]) {
    const y = years[0];
    const shares = seasonShares(input.seasonality);
    const evenMonthly =
      (y.fixedCosts +
        y.payrollCosts +
        (y.socialTax ?? 0) +
        (y.otherCosts ?? 0) +
        (y.propertyTax ?? 0) +
        (y.fixedTax ?? 0) +
        y.tax) /
      12;
    let cash = assetBase.working;
    for (let m = 0; m < 12; m++) {
      const share = shares[m];
      const inflow = y.revenue * share;
      const operatingOutflow =
        (y.variableCosts + (y.energyCosts ?? 0) + (y.turnoverTax ?? 0)) *
          share +
        evenMonthly;
      const debtPayment = schedule[m]?.payment ?? 0;
      const net = inflow - operatingOutflow - debtPayment;
      cash += net;
      monthlyCashFlow.push({
        month: m + 1,
        inflow: round(inflow),
        operatingOutflow: round(operatingOutflow),
        debtPayment: round(debtPayment),
        net: round(net),
        closingCash: round(cash),
      });
    }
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

  // Zararsizlik nuqtasi 1-yil tuzilmasi bo'yicha: hajmga bog'liq xarajatlar
  // birlikka bo'linadi, qolganlari doimiy hisoblanadi.
  const y1 = years[0];
  const revenueNormsRate = input.applyCostNorms
    ? COST_NORMS.filter((norm) => norm.base === "revenue").reduce(
        (s, norm) => s + norm.ratePercent / 100,
        0
      )
    : 0;
  const netPrice = netOfVat(input.unitPrice);
  const contributionPerUnit =
    netPrice -
    netOfVat(input.variableCostPerUnit) -
    (input.annualVolume > 0
      ? netOfVat(energyBase) / input.annualVolume
      : 0) -
    netPrice * revenueNormsRate -
    input.unitPrice * turnoverTaxRate;
  const revenueNormsY1 = y1 ? y1.revenue * revenueNormsRate : 0;
  const totalFixed = y1
    ? y1.fixedCosts +
      y1.payrollCosts +
      (y1.socialTax ?? 0) +
      ((y1.otherCosts ?? 0) - revenueNormsY1) +
      (y1.propertyTax ?? 0) +
      (y1.fixedTax ?? 0) +
      y1.depreciation
    : 0;
  const breakEvenUnits =
    contributionPerUnit > 0 ? round(totalFixed / contributionPerUnit, 0) : null;
  const breakEvenRevenue =
    breakEvenUnits === null ? null : round(breakEvenUnits * netPrice);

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
    vatExcluded,
    taxRegime: regime,
    otherCostItems,
    repaymentMethod,
    graceInterest,
    capitalizedInterest,
    monthlyCashFlow,
  };
}
