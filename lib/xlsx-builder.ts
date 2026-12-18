import writeExcelFile from "write-excel-file/node";
import { calculateScenarios } from "./analysis";
import { isCyrillic } from "./document";
import { t } from "./labels";
import { latinToCyrillic } from "./translit";
import type { AssetCategory, StoredPlan, YearRow } from "./types";

type Value = string | number | null | undefined;

const MONEY = "#,##0";
const DECIMAL = "#,##0.00";

/** Hujjatdagi jadvallar Excel'da haqiqiy son sifatida (matn emas). */
export async function buildXlsxBuffer(plan: StoredPlan): Promise<Buffer> {
  const { input, financials: fin } = plan;
  const L = t(input.language);
  const ru = input.language === "ru";
  const cyr = isCyrillic(plan);
  const tr = (text: string) => (cyr ? latinToCyrillic(text) : text);
  const names = ru
    ? ["Показатели", "Инвестиции", "Прогноз", "Кредит по месяцам", "Денежный поток", "Сценарии"]
    : ["Ko'rsatkichlar", "Investitsiya", "Prognoz", "Kredit jadvali", "Pul oqimi", "Ssenariylar"].map(tr);

  const text = (value: string, bold = false) => ({
    value: tr(value),
    type: String,
    wrap: true,
    ...(bold ? { fontWeight: "bold" as const } : {}),
  });
  const cell = (value: Value, format = MONEY, bold = false) => {
    if (value === null || value === undefined || value === "") return null;
    if (typeof value === "string") return text(value, bold);
    return {
      value,
      type: Number,
      format,
      ...(bold ? { fontWeight: "bold" as const } : {}),
    };
  };
  const head = (...titles: string[]) =>
    titles.map((title) => ({ ...text(title, true), backgroundColor: "#E8F3F0" }));
  const orNa = (value: number | null) => value ?? L.notAvailable;

  const indicators = [
    head(L.indicator, L.value),
    [text(L.projectName), text(input.projectName)],
    [text(input.applicantType && input.applicantType !== "company" ? L.personName : L.company), text(input.companyName)],
    [text(L.totalInvestment), cell(fin.totalInvestment)],
    [text(L.ownFunds), cell(fin.ownFunds)],
    [text(L.loanAmount), cell(fin.loanAmount)],
    [text(`${L.interestRate}, %`), cell(input.interestRate, DECIMAL)],
    [text(`${L.loanTerm}, ${L.months}`), cell(input.loanTermMonths)],
    [text(`${L.discountRate}, %`), cell(input.discountRate, DECIMAL)],
    [text(L.npv), cell(fin.npv)],
    [text(`${L.irr}, %`), cell(orNa(fin.irr), DECIMAL)],
    [text(`${L.payback}, ${L.years}`), cell(orNa(fin.paybackPeriodYears), DECIMAL)],
    [text(`${L.discountedPayback}, ${L.years}`), cell(orNa(fin.discountedPaybackYears), DECIMAL)],
    [text(L.profitabilityIndex), cell(orNa(fin.profitabilityIndex), DECIMAL)],
    [text(L.breakEvenUnits), cell(orNa(fin.breakEvenUnits))],
    [text(L.breakEvenRevenue), cell(orNa(fin.breakEvenRevenue))],
    [text(L.totalInterestPaid), cell(fin.totalInterest)],
    [text(L.averageDscr), cell(orNa(fin.averageDscr), DECIMAL)],
    [text(L.minDscr), cell(orNa(fin.minDscr), DECIMAL)],
  ];

  const categories: Record<AssetCategory, string> = {
    building: L.catBuilding,
    equipment: L.catEquipment,
    other: L.catOther,
    working: L.catWorking,
  };
  const investment = [
    head(L.item, L.category, L.amount),
    ...fin.investmentItems.map((item) => [
      text(item.name),
      item.category ? text(categories[item.category]) : null,
      cell(item.amount),
    ]),
    [text(L.total, true), null, cell(fin.totalInvestment, MONEY, true)],
    [],
    head(L.fundingSources, "", L.amount),
    [text(L.ownFunds), null, cell(fin.ownFunds)],
    [text(L.loanAmount), null, cell(fin.loanAmount)],
  ];

  type Row = [label: string, pick: (year: YearRow) => Value, format?: string, bold?: boolean];
  const rows: Row[] = [
    [L.volume, (y) => y.volume],
    [fin.vatExcluded ? L.revenueNet : L.revenue, (y) => y.revenue, MONEY, true],
    [L.variableCosts, (y) => y.variableCosts],
    [L.energyCosts, (y) => y.energyCosts],
    [L.fixedCosts, (y) => y.fixedCosts],
    [L.payrollCosts, (y) => y.payrollCosts],
    [L.socialTax, (y) => y.socialTax],
    [L.otherCosts, (y) => y.otherCosts],
    [L.propertyTax, (y) => y.propertyTax],
    [L.turnoverTax, (y) => y.turnoverTax],
    [L.fixedTax, (y) => y.fixedTax],
    [L.depreciation, (y) => y.depreciation],
    [L.ebit, (y) => y.ebit, MONEY, true],
    [L.interest, (y) => y.interest],
    [L.profitBeforeTax, (y) => y.profitBeforeTax],
    [L.tax, (y) => y.tax],
    [L.netProfit, (y) => y.netProfit, MONEY, true],
    [L.freeCashFlow, (y) => y.freeCashFlow],
    [L.debtService, (y) => y.debtService],
    [L.dscr, (y) => y.dscr, DECIMAL, true],
  ];
  const forecast = [
    head(L.indicator, ...fin.years.map((y) => `${y.year}-${L.year.toLowerCase()}`)),
    // Umuman qo'llanmagan moddalar (masalan, qat'iy soliq) ko'rsatilmaydi.
    ...rows
      .filter(([, pick]) => fin.years.some((y) => pick(y)))
      .map(([label, pick, format, bold]) => [
        text(label, bold),
        ...fin.years.map((y) => cell(pick(y), format, bold)),
      ]),
  ];

  const balance = ru ? "Остаток долга" : "Qarz qoldig'i";
  const loan = [
    head(L.month, L.principalRepaid, L.interestPaid, L.totalPayment, balance),
    ...fin.loanSchedule.map((r) => [
      cell(r.month),
      cell(r.principal),
      cell(r.interest),
      cell(r.payment),
      cell(r.closingBalance),
    ]),
  ];

  const cash = [
    head(L.month, L.inflow, L.operatingOutflow, L.debtPayment, L.netCash, L.closingCash),
    ...(fin.monthlyCashFlow ?? []).map((r) => [
      cell(r.month),
      cell(r.inflow),
      cell(r.operatingOutflow),
      cell(r.debtPayment),
      cell(r.net),
      cell(r.closingCash),
    ]),
  ];

  const scenarioNames = { pessimistic: L.pessimistic, base: L.base, optimistic: L.optimistic };
  const scenarios = [
    head(L.scenario, L.revenueYear1, L.netProfitYear1, L.npv, `${L.irr}, %`, L.minDscr),
    ...(plan.analysis?.scenarios ?? calculateScenarios(input, fin)).map((s) => [
      text(scenarioNames[s.key]),
      cell(s.revenueYear1),
      cell(s.netProfitYear1),
      cell(s.npv),
      cell(orNa(s.irr), DECIMAL),
      cell(orNa(s.minDscr), DECIMAL),
    ]),
  ];

  const wide = (first: number, count: number) => [
    { width: first },
    ...Array.from({ length: count }, () => ({ width: 20 })),
  ];
  const sheet = (index: number, data: unknown[][], first: number, count: number) => ({
    sheet: names[index],
    data: data as never,
    columns: wide(first, count),
    stickyRowsCount: 1,
  });

  const sheets = [
    sheet(0, indicators, 48, 1),
    sheet(1, investment, 40, 2),
    sheet(2, forecast, 46, fin.years.length),
    ...(fin.loanSchedule.length ? [sheet(3, loan, 10, 4)] : []),
    ...(fin.monthlyCashFlow?.length ? [sheet(4, cash, 10, 5)] : []),
    sheet(5, scenarios, 20, 5),
  ];
  return writeExcelFile(sheets, { fontFamily: "Times New Roman", fontSize: 12 }).toBuffer();
}
