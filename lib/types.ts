export type Language = "uz" | "ru";

/**
 * Investitsiya moddasi turi. Amortizatsiya stavkasi, mol-mulk solig'i va
 * ta'mirlash me'yorlari shunga qarab hisoblanadi.
 */
export type AssetCategory = "building" | "equipment" | "other" | "working";

export interface InvestmentItem {
  name: string;
  amount: number;
  /** Eski saqlangan rejalarda bo'lmasligi mumkin — validatsiya nomidan taxmin qiladi. */
  category?: AssetCategory;
}

/** general — QQS + foyda solig'i; turnover — aylanmadan soliq; fixed — qat'iy (oylik) soliq. */
export type TaxRegime = "general" | "turnover" | "fixed";

/** Kim uchun: tashkilot (MChJ, AJ...), yakka tartibdagi tadbirkor yoki jismoniy shaxs. */
/** O'zbek hujjat yozuvi: lotin (asosiy) yoki kirill (lotindan o'giriladi). */
export type Script = "latin" | "cyrillic";

export type ApplicantType = "company" | "entrepreneur" | "individual";

/** annuity — teng oylik to'lov; differentiated — asosiy qarz teng ulushlarda, foiz qoldiqqa. */
export type RepaymentMethod = "annuity" | "differentiated";

/** Imtiyozli davrda foiz: pay — har oy to'lanadi; capitalize — qarzga qo'shiladi. */
export type GraceInterest = "pay" | "capitalize";

export interface CollateralItem {
  /** Garov turi: ko'chmas mulk, uskuna, transport, kafillik va h.k. */
  type: string;
  description: string;
  /** Bozor bahosi, so'm */
  value: number;
}

export interface PlanInput {
  language: Language;
  /** Eski saqlangan rejalarda yo'q — "company" deb olinadi. */
  applicantType?: ApplicantType;
  /** Faqat o'zbek tili uchun; bo'lmasa — lotin. */
  script?: Script;

  // 1. Kompaniya
  companyName: string;
  legalForm: string;
  industry: string;
  region: string;
  foundedYear: string;
  employeesNow: string;

  // 1a. Rekvizitlar (bank hujjatining pasporti uchun; ixtiyoriy)
  stir: string;
  registration: string; // davlat ro'yxatidan o'tgan sana va raqami
  charterCapital: number; // ustav fondi, so'm
  founders: string; // ta'sischilar va ulushlari
  director: string;
  bankDetails: string; // hisob raqami va MFO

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
  /**
   * 1-yilda sotuv hajmining oylar bo'yicha taqsimoti, % (12 ta qiymat).
   * Bo'sh yoki yig'indisi 0 bo'lsa — teng taqsimlanadi.
   */
  seasonality: number[];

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
  repaymentMethod: RepaymentMethod;
  graceInterest: GraceInterest;
  collateralItems: CollateralItem[];

  // 6. Daromad / xarajat
  variableCostPerUnit: number;
  annualFixedCosts: number;
  newEmployees: number;
  averageSalary: number; // oylik, bir xodim
  socialTaxRate: number; // ijtimoiy soliq, ish haqiga nisbatan %, masalan 12

  // Energiya — 1-yil hajmi uchun yillik sarf va birlik narxi
  electricityKwh: number;
  electricityPrice: number;
  waterM3: number;
  waterPrice: number;
  gasM3: number;
  gasPrice: number;

  /** Ehtiyot qism, ta'mirlash, sug'urta, marketing va h.k. — bank shablonidagi me'yorlar. */
  applyCostNorms: boolean;

  revenueGrowthRate: number; // yillik %, masalan 10

  // Soliqlar
  taxRegime: TaxRegime;
  taxRate: number; // foyda solig'i %, masalan 15 (umumiy rejimda)
  /** Narx va xarajatlar QQS bilan kiritilganmi (umumiy rejimda QQS ajratib olinadi). */
  pricesIncludeVat: boolean;
  turnoverTaxRate: number; // aylanmadan olinadigan soliq %, masalan 4
  /** Qat'iy soliq, so'm/oy (YTT, jismoniy shaxs). 0 — soliqdan ozod. */
  fixedTaxMonthly?: number;
  propertyTaxRate: number; // mol-mulk solig'i %, masalan 1,5

  discountRate: number; // diskont stavkasi %, masalan 20
  projectionYears: number;
}

/** Bank shablonidagi "boshqa xarajatlar" moddasi (1-yil uchun). */
export interface OtherCostItem {
  key: string;
  base: number;
  ratePercent: number;
  amount: number;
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
  // Quyidagilar yangi; eski saqlangan rejalarda bo'lmaydi.
  energyCosts?: number;
  socialTax?: number;
  otherCosts?: number;
  propertyTax?: number;
  turnoverTax?: number;
  fixedTax?: number;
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
  // Yangi maydonlar; eski saqlangan rejalarda bo'lmaydi.
  /** Tushum va xarajatlar QQSsiz ko'rsatilganmi. */
  vatExcluded?: boolean;
  taxRegime?: TaxRegime;
  otherCostItems?: OtherCostItem[];
  repaymentMethod?: RepaymentMethod;
  graceInterest?: GraceInterest;
  /** Imtiyozli davrda qarzga qo'shilgan foiz (capitalize rejimida). */
  capitalizedInterest?: number;
  /** 1-yilning oylik pul oqimi. */
  monthlyCashFlow?: MonthRow[];
}

/** 1-yil oylik pul oqimi qatori. */
export interface MonthRow {
  month: number;
  /** Sotuvdan tushum (QQSsiz, agar QQS ajratilgan bo'lsa). */
  inflow: number;
  /** Xom ashyo, energiya, ish haqi, soliq va boshqa operatsion to'lovlar. */
  operatingOutflow: number;
  /** Kredit bo'yicha to'lov (foiz + asosiy qarz). */
  debtPayment: number;
  net: number;
  /** Oy oxiridagi pul qoldig'i (boshlang'ich — aylanma mablag'). */
  closingCash: number;
}

/** DSCR ni bank chegarasiga yetkazish uchun taklif. */
export interface DscrFix {
  kind:
    | "loanTerm"
    | "gracePeriod"
    | "repaymentMethod"
    | "unitPrice"
    | "annualVolume"
    | "loanAmount";
  /** Joriy va tavsiya etilgan qiymat. */
  from: number | string;
  to: number | string;
  /** Shu o'zgarishdan keyingi minimal DSCR. */
  minDscr: number;
  /** Oylik pul qoldig'i manfiyga tushmaydimi. */
  cashOk: boolean;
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
  // Kengaytirilgan hujjat bo'limlari — eski saqlangan rejalarda bo'lmaydi.
  executiveSummary?: string;
  swotAnalysis?: string;
  implementationPlan?: string;
  legalFramework?: string;
  socialImpact?: string;
}

/** Hujjatga qo'yilgan rasm. Fayl: data/images/<hujjat>/<id>.jpg */
export interface PlanImage {
  id: string;
  source: "ai" | "upload";
  caption?: string;
  width: number;
  height: number;
}

export interface StoredPlan {
  id: string;
  /** Hujjat egasi. Hisob joriy qilinishidan oldingi hujjatlarda yo'q. */
  ownerId?: string;
  /** Yaratilgan paytdagi narx, so'm. 0 yoki yo'q — bepul. */
  price?: number;
  images?: PlanImage[];
  /** Shu hujjat uchun yaratilgan AI rasmlar soni (o'chirilganlari ham). */
  aiImagesUsed?: number;
  createdAt: string;
  updatedAt?: string;
  input: PlanInput;
  financials: Financials;
  sections: GeneratedSections;
  /** Senariy va sezgirlik tahlili. Eski saqlangan rejalarda bo'lmasligi mumkin. */
  analysis?: ProjectAnalysis;
  /** Bank talablariga moslik tekshiruvi natijasi. */
  readiness?: RuleResult[];
  /** DSCR past bo'lsa — tuzatish takliflari. */
  fixes?: DscrFix[];
}
