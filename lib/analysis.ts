import { calculateFinancials } from "./finance";
import type {
  FactorKey,
  Financials,
  PlanInput,
  ProjectAnalysis,
  SafetyMargin,
  ScenarioRow,
  SensitivityRow,
} from "./types";

/** Sezgirlik tahlilida o'zgartiriladigan omillar. */
export const FACTOR_KEYS: FactorKey[] = [
  "unitPrice",
  "annualVolume",
  "variableCostPerUnit",
  "annualFixedCosts",
  "interestRate",
];

/** Omil oshsa loyihaga foydami yoki zararmi. */
const FACTOR_IS_FAVOURABLE: Record<FactorKey, boolean> = {
  unitPrice: true,
  annualVolume: true,
  variableCostPerUnit: false,
  annualFixedCosts: false,
  interestRate: false,
};

/** Senariy koeffitsientlari: omil -> ko'paytuvchi. */
const SCENARIO_FACTORS: Record<
  "pessimistic" | "optimistic",
  Partial<Record<FactorKey, number>>
> = {
  pessimistic: {
    unitPrice: 0.9,
    annualVolume: 0.85,
    variableCostPerUnit: 1.1,
    annualFixedCosts: 1.05,
  },
  optimistic: {
    unitPrice: 1.05,
    annualVolume: 1.1,
    variableCostPerUnit: 0.95,
  },
};

export const SENSITIVITY_DELTAS = [-20, -10, 10, 20];

function withFactors(
  input: PlanInput,
  factors: Partial<Record<FactorKey, number>>
): PlanInput {
  const next: PlanInput = { ...input };
  for (const [key, multiplier] of Object.entries(factors)) {
    const factorKey = key as FactorKey;
    next[factorKey] = input[factorKey] * (multiplier as number);
  }
  return next;
}

function summarize(
  key: ScenarioRow["key"],
  fin: Financials
): ScenarioRow {
  const year1 = fin.years[0];
  return {
    key,
    revenueYear1: year1 ? year1.revenue : 0,
    netProfitYear1: year1 ? year1.netProfit : 0,
    npv: fin.npv,
    irr: fin.irr,
    paybackPeriodYears: fin.paybackPeriodYears,
    minDscr: fin.minDscr,
  };
}

export function calculateScenarios(
  input: PlanInput,
  base: Financials
): ScenarioRow[] {
  return [
    summarize(
      "pessimistic",
      calculateFinancials(withFactors(input, SCENARIO_FACTORS.pessimistic))
    ),
    summarize("base", base),
    summarize(
      "optimistic",
      calculateFinancials(withFactors(input, SCENARIO_FACTORS.optimistic))
    ),
  ];
}

export function calculateSensitivity(input: PlanInput): SensitivityRow[] {
  return FACTOR_KEYS.map((factor) => {
    const npv: number[] = [];
    const minDscr: (number | null)[] = [];
    for (const delta of SENSITIVITY_DELTAS) {
      const fin = calculateFinancials(
        withFactors(input, { [factor]: 1 + delta / 100 })
      );
      npv.push(fin.npv);
      minDscr.push(fin.minDscr);
    }
    return { factor, npv, minDscr };
  });
}

/**
 * Omil qaysi chegaraga qadar yomonlashsa ham loyiha NPV >= 0 bo'lib qoladi.
 * Ikkiga bo'lish (bisection) usuli bilan qidiriladi.
 */
/** DSCR zaxirasi hisoblanadigan chegara — bank amaliyotidagi minimal daraja. */
export const DSCR_FLOOR = 1.2;

export function calculateSafetyMargins(
  input: PlanInput,
  base: Financials
): SafetyMargin[] {
  return FACTOR_KEYS.map((factor) => {
    // Foiz stavkasi loyiha NPV siga ta'sir qilmaydi (NPV moliyalashtirishgacha
    // bo'lgan pul oqimidan hisoblanadi), lekin kredit xizmatiga — ta'sir qiladi.
    // Shuning uchun uning zaxirasi DSCR bo'yicha o'lchanadi.
    const basis: SafetyMargin["basis"] =
      factor === "interestRate" ? "dscr" : "npv";
    const favourable = FACTOR_IS_FAVOURABLE[factor];

    // Boshlang'ich holatda chegara allaqachon buzilgan bo'lsa, zaxira yo'q.
    if (basis === "npv" && base.npv <= 0) {
      return { factor, tolerancePercent: null, basis };
    }
    if (
      basis === "dscr" &&
      (base.minDscr === null || base.minDscr <= DSCR_FLOOR)
    ) {
      return { factor, tolerancePercent: null, basis };
    }

    /** Berilgan yomonlashishda chegaradan yuqoridamizmi? */
    const stillSafe = (worsenPercent: number): boolean => {
      const multiplier = favourable
        ? 1 - worsenPercent / 100
        : 1 + worsenPercent / 100;
      if (multiplier < 0) return false;
      const fin = calculateFinancials(
        withFactors(input, { [factor]: multiplier })
      );
      if (basis === "npv") return fin.npv > 0;
      return fin.minDscr !== null && fin.minDscr > DSCR_FLOOR;
    };

    const maxWorsen = favourable ? 99 : 500;
    if (stillSafe(maxWorsen)) return { factor, tolerancePercent: null, basis };

    let low = 0;
    let high = maxWorsen;
    for (let i = 0; i < 60; i++) {
      const mid = (low + high) / 2;
      if (stillSafe(mid)) low = mid;
      else high = mid;
    }
    return { factor, tolerancePercent: Math.round(low * 10) / 10, basis };
  });
}

export function analyzeProject(
  input: PlanInput,
  base: Financials
): ProjectAnalysis {
  return {
    scenarios: calculateScenarios(input, base),
    deltas: SENSITIVITY_DELTAS,
    sensitivity: calculateSensitivity(input),
    safetyMargins: calculateSafetyMargins(input, base),
  };
}
