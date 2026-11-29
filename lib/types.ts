export type Language = "uz" | "ru";

export interface InvestmentItem {
  name: string;
  amount: number;
}

export interface CollateralItem {
  /** Garov turi: ko'chmas mulk, uskuna, transport, kafillik va h.k. */
  type: string;
  description: string;
  /** Bozor bahosi, so'm */
  value: number;
}

export interface PlanInput {
  language: Language;

  // 1. Kompaniya
  companyName: string;
  legalForm: string;
  industry: string;
  region: string;
  foundedYear: string;
  employeesNow: string;

  // 2. Loyiha
  projectName: string;
  projectGoal: string;
  projectDescription: string;
  implementationMonths: number;

  // 3. Mahsulot / xizmat
  productName: string;
  productDescription: string;
  unitName: string;
  unitPrice: number;
  annualVolume: number;

  // 4. Bozor
  targetCustomers: string;
  competitors: string;
  advantages: string;

  // 5. Investitsiya va moliyalashtirish
  investmentItems: InvestmentItem[];
  ownFunds: number;
  loanAmount: number;
  interestRate: number; // yillik %, masalan 18
  loanTermMonths: number;
  gracePeriodMonths: number;
  collateralItems: CollateralItem[];

  // 6. Daromad / xarajat
  variableCostPerUnit: number;
  annualFixedCosts: number;
  newEmployees: number;
  averageSalary: number; // oylik, bir xodim
  revenueGrowthRate: number; // yillik %, masalan 10
  taxRate: number; // foyda solig'i %, masalan 15
  discountRate: number; // diskont stavkasi %, masalan 20
  projectionYears: number;
}

export interface LoanScheduleRow {
  month: number;
  openingBalance: number;
  payment: number;
  interest: number;
  principal: number;
  closingBalance: number;
}

export interface YearRow {
  year: number;
  volume: number;
  revenue: number;
  variableCosts: number;
  fixedCosts: number;
  payrollCosts: number;
  depreciation: number;
  ebit: number;
  interest: number;
  profitBeforeTax: number;
  tax: number;
  netProfit: number;
  principalRepaid: number;
  freeCashFlow: number;
  debtService: number;
  dscr: number | null;
}

export interface Financials {
  totalInvestment: number;
  investmentItems: InvestmentItem[];
  ownFunds: number;
  loanAmount: number;
  monthlyPayment: number;
  totalInterest: number;
  loanSchedule: LoanScheduleRow[];
  loanScheduleByYear: {
    year: number;
    interest: number;
    principal: number;
    total: number;
  }[];
  years: YearRow[];
  npv: number;
  irr: number | null;
  paybackPeriodYears: number | null;
  discountedPaybackYears: number | null;
  breakEvenUnits: number | null;
  breakEvenRevenue: number | null;
  averageDscr: number | null;
  minDscr: number | null;
  profitabilityIndex: number | null;
  jobsCreated: number;
}

// ===== Senariy va sezgirlik tahlili =====

export type FactorKey =
  | "unitPrice"
  | "annualVolume"
  | "variableCostPerUnit"
  | "annualFixedCosts"
  | "interestRate";

export interface ScenarioRow {
  key: "pessimistic" | "base" | "optimistic";
  revenueYear1: number;
  netProfitYear1: number;
  npv: number;
  irr: number | null;
  paybackPeriodYears: number | null;
  minDscr: number | null;
}

export interface SensitivityRow {
  factor: FactorKey;
  npv: number[];
  minDscr: (number | null)[];
}

export interface SafetyMargin {
  factor: FactorKey;
  /**
   * Omil necha foizga yomonlasha olishi. Chegara `basis` ga bog'liq:
   * "npv" — NPV nolga tushgunga qadar, "dscr" — minimal DSCR chegaraga tushgunga qadar.
   */
  tolerancePercent: number | null;
  basis: "npv" | "dscr";
}

export interface ProjectAnalysis {
  scenarios: ScenarioRow[];
  deltas: number[];
  sensitivity: SensitivityRow[];
  safetyMargins: SafetyMargin[];
}

// ===== Bank talablariga moslik =====

export type RuleLevel = "ok" | "warn" | "fail";

export interface RuleResult {
  id: string;
  level: RuleLevel;
  title: string;
  detail: string;
}

export interface GeneratedSections {
  companyOverview: string;
  projectDescription: string;
  productDescription: string;
  marketAnalysis: string;
  marketingPlan: string;
  operationalPlan: string;
  organizationalPlan: string;
  investmentCommentary: string;
  financialCommentary: string;
  efficiencyCommentary: string;
  riskAnalysis: string;
  conclusion: string;
}

export interface StoredPlan {
  id: string;
  createdAt: string;
  updatedAt?: string;
  input: PlanInput;
  financials: Financials;
  sections: GeneratedSections;
  /** Senariy va sezgirlik tahlili. Eski saqlangan rejalarda bo'lmasligi mumkin. */
  analysis?: ProjectAnalysis;
  /** Bank talablariga moslik tekshiruvi natijasi. */
  readiness?: RuleResult[];
}
