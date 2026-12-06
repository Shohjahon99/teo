import type {
  ApplicantType,
  AssetCategory,
  CollateralItem,
  InvestmentItem,
  Language,
  PlanInput,
} from "./types";

type Result =
  | { ok: true; value: PlanInput }
  | { ok: false; error: string };

function str(source: Record<string, unknown>, key: string, max = 4000): string {
  const value = source[key];
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function num(source: Record<string, unknown>, key: string): number {
  const value = source[key];
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Number(value.replace(/\s/g, "").replace(",", "."));
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function bool(
  source: Record<string, unknown>,
  key: string,
  fallback: boolean
): boolean {
  const value = source[key];
  return typeof value === "boolean" ? value : fallback;
}

/** Bo'sh qoldirilgan maydon uchun standart qiymat, 0 esa ataylab kiritilgan bo'lishi mumkin. */
function numOr(
  source: Record<string, unknown>,
  key: string,
  fallback: number
): number {
  const value = source[key];
  return value === undefined || value === null || value === ""
    ? fallback
    : num(source, key);
}

const ASSET_CATEGORIES: AssetCategory[] = [
  "building",
  "equipment",
  "other",
  "working",
];

/** Turi ko'rsatilmagan modda (eski so'rovlar) uchun nomidan taxmin. */
export function guessCategory(name: string): AssetCategory {
  const s = name.toLowerCase();
  if (/aylanma|оборот|xom ashyo|сырь/.test(s)) return "working";
  if (/bino|qurilish|ta'mir|inshoot|здани|строит|ремонт|сооруж/.test(s)) {
    return "building";
  }
  if (/transport|mashina|avtomobil|mebel|kompyuter|транспорт|мебел/.test(s)) {
    return "other";
  }
  return "equipment";
}

export function parsePlanInput(body: unknown): Result {
  if (typeof body !== "object" || body === null) {
    return { ok: false, error: "Ma'lumotlar yuborilmadi" };
  }
  const src = body as Record<string, unknown>;

  const language: Language = str(src, "language") === "ru" ? "ru" : "uz";

  const rawItems = Array.isArray(src.investmentItems) ? src.investmentItems : [];
  const investmentItems: InvestmentItem[] = rawItems
    .slice(0, 30)
    .map((item) => {
      const obj = (item ?? {}) as Record<string, unknown>;
      const name = str(obj, "name", 200);
      const rawCategory = str(obj, "category", 20);
      return {
        name,
        amount: Math.max(num(obj, "amount"), 0),
        category: ASSET_CATEGORIES.includes(rawCategory as AssetCategory)
          ? (rawCategory as AssetCategory)
          : guessCategory(name),
      };
    })
    .filter((item) => item.name !== "" && item.amount > 0);

  const rawCollateral = Array.isArray(src.collateralItems)
    ? src.collateralItems
    : [];
  const collateralItems: CollateralItem[] = rawCollateral
    .slice(0, 20)
    .map((item) => {
      const obj = (item ?? {}) as Record<string, unknown>;
      return {
        type: str(obj, "type", 100),
        description: str(obj, "description", 500),
        value: Math.max(num(obj, "value"), 0),
      };
    })
    .filter((item) => item.type !== "" || item.value > 0);

  const applicantRaw = str(src, "applicantType");
  const applicantType: ApplicantType =
    applicantRaw === "entrepreneur" || applicantRaw === "individual"
      ? applicantRaw
      : "company";
  const regimeRaw = str(src, "taxRegime");

  const input: PlanInput = {
    language,
    applicantType,
    script: language === "uz" && str(src, "script") === "cyrillic" ? "cyrillic" : "latin",
    companyName: str(src, "companyName", 300),
    legalForm: str(src, "legalForm", 100),
    industry: str(src, "industry", 200),
    region: str(src, "region", 200),
    foundedYear: str(src, "foundedYear", 20),
    employeesNow: str(src, "employeesNow", 20),

    stir: str(src, "stir", 20),
    registration: str(src, "registration", 200),
    charterCapital: Math.max(num(src, "charterCapital"), 0),
    founders: str(src, "founders", 1000),
    director: str(src, "director", 200),
    bankDetails: str(src, "bankDetails", 300),

    projectName: str(src, "projectName", 300),
    projectGoal: str(src, "projectGoal", 1000),
    projectDescription: str(src, "projectDescription", 4000),
    implementationMonths: clamp(num(src, "implementationMonths") || 12, 1, 120),

    productName: str(src, "productName", 300),
    productDescription: str(src, "productDescription", 4000),
    unitName: str(src, "unitName", 50) || "dona",
    unitPrice: Math.max(num(src, "unitPrice"), 0),
    annualVolume: Math.max(num(src, "annualVolume"), 0),
    seasonality: Array.isArray(src.seasonality)
      ? Array.from({ length: 12 }, (_, i) =>
          clamp(Number((src.seasonality as unknown[])[i]) || 0, 0, 100)
        )
      : [],

    targetCustomers: str(src, "targetCustomers", 2000),
    competitors: str(src, "competitors", 2000),
    advantages: str(src, "advantages", 2000),

    investmentItems,
    ownFunds: Math.max(num(src, "ownFunds"), 0),
    loanAmount: Math.max(num(src, "loanAmount"), 0),
    interestRate: clamp(num(src, "interestRate"), 0, 200),
    loanTermMonths: clamp(num(src, "loanTermMonths") || 36, 1, 360),
    gracePeriodMonths: clamp(num(src, "gracePeriodMonths"), 0, 120),
    repaymentMethod:
      str(src, "repaymentMethod") === "differentiated"
        ? "differentiated"
        : "annuity",
    graceInterest:
      str(src, "graceInterest") === "capitalize" ? "capitalize" : "pay",
    collateralItems,

    variableCostPerUnit: Math.max(num(src, "variableCostPerUnit"), 0),
    annualFixedCosts: Math.max(num(src, "annualFixedCosts"), 0),
    newEmployees: clamp(num(src, "newEmployees"), 0, 10000),
    averageSalary: Math.max(num(src, "averageSalary"), 0),
    socialTaxRate: clamp(numOr(src, "socialTaxRate", 12), 0, 100),

    electricityKwh: Math.max(num(src, "electricityKwh"), 0),
    electricityPrice: Math.max(num(src, "electricityPrice"), 0),
    waterM3: Math.max(num(src, "waterM3"), 0),
    waterPrice: Math.max(num(src, "waterPrice"), 0),
    gasM3: Math.max(num(src, "gasM3"), 0),
    gasPrice: Math.max(num(src, "gasPrice"), 0),
    applyCostNorms: bool(src, "applyCostNorms", true),

    revenueGrowthRate: clamp(num(src, "revenueGrowthRate"), -50, 200),
    taxRegime:
      regimeRaw === "turnover" || regimeRaw === "fixed" ? regimeRaw : "general",
    taxRate: clamp(num(src, "taxRate"), 0, 100),
    pricesIncludeVat: bool(src, "pricesIncludeVat", true),
    turnoverTaxRate: clamp(numOr(src, "turnoverTaxRate", 4), 0, 100),
    propertyTaxRate: clamp(numOr(src, "propertyTaxRate", 1.5), 0, 100),
    fixedTaxMonthly: Math.max(num(src, "fixedTaxMonthly"), 0),
    discountRate: clamp(num(src, "discountRate") || 20, 0.1, 200),
    projectionYears: clamp(num(src, "projectionYears") || 5, 1, 10),
  };

  if (!input.companyName) {
    return {
      ok: false,
      error:
        applicantType === "company"
          ? "Tashkilot nomini kiriting"
          : "Familiya, ism va otasining ismini kiriting",
    };
  }
  if (!input.projectName) {
    return { ok: false, error: "Loyiha nomini kiriting" };
  }
  if (investmentItems.length === 0) {
    return {
      ok: false,
      error: "Kamida bitta investitsiya moddasini summasi bilan kiriting",
    };
  }
  if (input.unitPrice <= 0 || input.annualVolume <= 0) {
    return {
      ok: false,
      error: "Mahsulot narxi va yillik hajmi noldan katta bo'lishi kerak",
    };
  }
  if (input.gracePeriodMonths >= input.loanTermMonths) {
    return {
      ok: false,
      error: "Imtiyozli davr kredit muddatidan qisqa bo'lishi kerak",
    };
  }

  return { ok: true, value: input };
}
