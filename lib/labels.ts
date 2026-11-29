import type { Language } from "./types";

type Dict = Record<string, string>;

const uz: Dict = {
  docTitle: "BIZNES-REJA VA TEXNIK-IQTISODIY ASOSLASH",
  passport: "1. Loyiha pasporti",
  companyOverview: "2. Kompaniya haqida ma'lumot",
  projectDescription: "3. Loyiha tavsifi va maqsadi",
  productDescription: "4. Mahsulot va xizmat tavsifi",
  marketAnalysis: "5. Bozor tahlili",
  marketingPlan: "6. Marketing rejasi",
  operationalPlan: "7. Ishlab chiqarish va operatsion reja",
  organizationalPlan: "8. Tashkiliy reja va kadrlar",
  investmentPlan: "9. Investitsiya rejasi",
  financialPlan: "10. Moliyaviy reja",
  efficiency: "11. Loyiha samaradorligi ko'rsatkichlari",
  scenarioAnalysis: "12. Senariy va sezgirlik tahlili",
  riskAnalysis: "13. Xavflar tahlili va ularni kamaytirish",
  conclusion: "14. Xulosa",

  // Senariy tahlili
  scenarioTable: "Senariylar bo'yicha ko'rsatkichlar",
  scenario: "Senariy",
  pessimistic: "Pessimistik",
  base: "Realistik",
  optimistic: "Optimistik",
  scenarioNote:
    "Pessimistik senariyda narx 10% pasayadi, sotuv hajmi 15% kamayadi, o'zgaruvchan xarajatlar 10% va doimiy xarajatlar 5% oshadi. Optimistik senariyda narx 5% va hajm 10% oshadi, o'zgaruvchan xarajatlar 5% kamayadi.",
  revenueYear1: "1-yil tushumi",
  netProfitYear1: "1-yil sof foydasi",

  sensitivityTable: "Sezgirlik tahlili: omil o'zgarganda NPV (so'm)",
  sensitivityDscrTable: "Sezgirlik tahlili: omil o'zgarganda minimal DSCR",
  factor: "Omil",
  factorUnitPrice: "Mahsulot narxi",
  factorAnnualVolume: "Sotuv hajmi",
  factorVariableCost: "O'zgaruvchan xarajat",
  factorFixedCosts: "Doimiy xarajatlar",
  factorInterestRate: "Kredit foiz stavkasi",

  safetyTable: "Zaxira chegaralari",
  safetyLimit: "Ruxsat etilgan yomonlashish",
  safetyBasis: "Chegara mezoni",
  basisNpv: "NPV = 0",
  basisDscr: "DSCR = 1,2",
  noSafety: "zaxira yo'q",

  // Pasport
  company: "Tashkilot nomi",
  legalForm: "Tashkiliy-huquqiy shakl",
  industry: "Faoliyat sohasi",
  region: "Joylashuvi",
  projectName: "Loyiha nomi",
  totalInvestment: "Loyihaning umumiy qiymati",
  ownFunds: "O'z mablag'lari",
  loanAmount: "So'ralayotgan kredit summasi",
  interestRate: "Kredit foiz stavkasi",
  loanTerm: "Kredit muddati",
  gracePeriod: "Imtiyozli davr",
  implementationPeriod: "Amalga oshirish muddati",
  jobsCreated: "Yangi ish o'rinlari",

  // Jadvallar
  investmentTable: "Investitsiya tarkibi",
  item: "Ko'rsatkich",
  amount: "Summa (so'm)",
  share: "Ulushi (%)",
  total: "JAMI",
  fundingSources: "Moliyalashtirish manbalari",

  financialForecast: "Daromad va xarajatlar prognozi (so'm)",
  year: "Yil",
  volume: "Hajm (natura)",
  revenue: "Sotuvdan tushum",
  variableCosts: "O'zgaruvchan xarajatlar",
  fixedCosts: "Doimiy xarajatlar",
  payrollCosts: "Mehnatga haq to'lash",
  depreciation: "Amortizatsiya",
  ebit: "Operatsion foyda (EBIT)",
  interest: "Kredit foizlari",
  profitBeforeTax: "Soliqqa qadar foyda",
  tax: "Foyda solig'i",
  netProfit: "Sof foyda",
  freeCashFlow: "Erkin pul oqimi",
  debtService: "Kredit xizmati (foiz + asosiy qarz)",
  dscr: "DSCR",

  loanTable: "Kredit qaytarish jadvali (yillar bo'yicha, so'm)",
  principalRepaid: "Asosiy qarz",
  interestPaid: "Foizlar",
  totalPayment: "Jami to'lov",
  monthlyPayment: "Oylik annuitet to'lovi",
  totalInterestPaid: "Jami to'lanadigan foiz",

  efficiencyTable: "Samaradorlik ko'rsatkichlari",
  indicator: "Ko'rsatkich",
  value: "Qiymat",
  npv: "Sof joriy qiymat (NPV)",
  irr: "Ichki rentabellik darajasi (IRR)",
  payback: "Qoplanish muddati",
  discountedPayback: "Diskontlangan qoplanish muddati",
  profitabilityIndex: "Rentabellik indeksi (PI)",
  breakEvenUnits: "Zararsizlik nuqtasi (hajm)",
  breakEvenRevenue: "Zararsizlik nuqtasi (tushum)",
  averageDscr: "O'rtacha DSCR",
  minDscr: "Minimal DSCR",
  discountRate: "Diskont stavkasi",

  years: "yil",
  months: "oy",
  notAvailable: "aniqlanmadi",
  generatedOn: "Tayyorlangan sana",
};

const ru: Dict = {
  docTitle: "БИЗНЕС-ПЛАН И ТЕХНИКО-ЭКОНОМИЧЕСКОЕ ОБОСНОВАНИЕ",
  passport: "1. Паспорт проекта",
  companyOverview: "2. Сведения о компании",
  projectDescription: "3. Описание и цели проекта",
  productDescription: "4. Описание продукции и услуг",
  marketAnalysis: "5. Анализ рынка",
  marketingPlan: "6. Маркетинговый план",
  operationalPlan: "7. Производственный и операционный план",
  organizationalPlan: "8. Организационный план и персонал",
  investmentPlan: "9. Инвестиционный план",
  financialPlan: "10. Финансовый план",
  efficiency: "11. Показатели эффективности проекта",
  scenarioAnalysis: "12. Сценарный анализ и анализ чувствительности",
  riskAnalysis: "13. Анализ рисков и меры по их снижению",
  conclusion: "14. Заключение",

  scenarioTable: "Показатели по сценариям",
  scenario: "Сценарий",
  pessimistic: "Пессимистический",
  base: "Реалистический",
  optimistic: "Оптимистический",
  scenarioNote:
    "В пессимистическом сценарии цена снижается на 10%, объём продаж — на 15%, переменные расходы растут на 10%, постоянные — на 5%. В оптимистическом цена растёт на 5%, объём — на 10%, переменные расходы снижаются на 5%.",
  revenueYear1: "Выручка 1-го года",
  netProfitYear1: "Чистая прибыль 1-го года",

  sensitivityTable: "Анализ чувствительности: NPV при изменении фактора (сум)",
  sensitivityDscrTable:
    "Анализ чувствительности: минимальный DSCR при изменении фактора",
  factor: "Фактор",
  factorUnitPrice: "Цена продукции",
  factorAnnualVolume: "Объём продаж",
  factorVariableCost: "Переменные расходы",
  factorFixedCosts: "Постоянные расходы",
  factorInterestRate: "Процентная ставка по кредиту",

  safetyTable: "Запас прочности",
  safetyLimit: "Допустимое ухудшение",
  safetyBasis: "Критерий границы",
  basisNpv: "NPV = 0",
  basisDscr: "DSCR = 1,2",
  noSafety: "запаса нет",

  company: "Наименование организации",
  legalForm: "Организационно-правовая форма",
  industry: "Сфера деятельности",
  region: "Местоположение",
  projectName: "Наименование проекта",
  totalInvestment: "Общая стоимость проекта",
  ownFunds: "Собственные средства",
  loanAmount: "Запрашиваемая сумма кредита",
  interestRate: "Процентная ставка по кредиту",
  loanTerm: "Срок кредита",
  gracePeriod: "Льготный период",
  implementationPeriod: "Срок реализации",
  jobsCreated: "Новые рабочие места",

  investmentTable: "Структура инвестиций",
  item: "Показатель",
  amount: "Сумма (сум)",
  share: "Доля (%)",
  total: "ИТОГО",
  fundingSources: "Источники финансирования",

  financialForecast: "Прогноз доходов и расходов (сум)",
  year: "Год",
  volume: "Объём (натур.)",
  revenue: "Выручка от реализации",
  variableCosts: "Переменные расходы",
  fixedCosts: "Постоянные расходы",
  payrollCosts: "Оплата труда",
  depreciation: "Амортизация",
  ebit: "Операционная прибыль (EBIT)",
  interest: "Проценты по кредиту",
  profitBeforeTax: "Прибыль до налогообложения",
  tax: "Налог на прибыль",
  netProfit: "Чистая прибыль",
  freeCashFlow: "Свободный денежный поток",
  debtService: "Обслуживание долга (проценты + основной долг)",
  dscr: "DSCR",

  loanTable: "График погашения кредита (по годам, сум)",
  principalRepaid: "Основной долг",
  interestPaid: "Проценты",
  totalPayment: "Всего платежей",
  monthlyPayment: "Месячный аннуитетный платёж",
  totalInterestPaid: "Всего проценты к уплате",

  efficiencyTable: "Показатели эффективности",
  indicator: "Показатель",
  value: "Значение",
  npv: "Чистая приведённая стоимость (NPV)",
  irr: "Внутренняя норма доходности (IRR)",
  payback: "Срок окупаемости",
  discountedPayback: "Дисконтированный срок окупаемости",
  profitabilityIndex: "Индекс рентабельности (PI)",
  breakEvenUnits: "Точка безубыточности (объём)",
  breakEvenRevenue: "Точка безубыточности (выручка)",
  averageDscr: "Средний DSCR",
  minDscr: "Минимальный DSCR",
  discountRate: "Ставка дисконтирования",

  years: "лет",
  months: "мес.",
  notAvailable: "не определено",
  generatedOn: "Дата подготовки",
};

export function t(lang: Language): Dict {
  return lang === "ru" ? ru : uz;
}

// Brauzer va server bir xil natija berishi uchun Intl'ga tayanmaymiz:
// uz-UZ/ru-RU uchun guruhlash belgisi muhitga qarab farq qiladi.
// O'zbek va rus hujjatlarida qabul qilingan format: razryad — bo'shliq, kasr — vergul.
function group(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

export function formatMoney(value: number): string {
  const rounded = Math.round(value);
  const sign = rounded < 0 ? "-" : "";
  return sign + group(String(Math.abs(rounded)));
}

export function formatNumber(value: number): string {
  const sign = value < 0 ? "-" : "";
  const abs = Math.abs(value);
  const fixed = Math.round(abs * 100) / 100;
  const [whole, fraction] = fixed.toFixed(2).split(".");
  const trimmed = fraction.replace(/0+$/, "");
  return sign + group(whole) + (trimmed ? `,${trimmed}` : "");
}
