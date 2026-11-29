import { formatMoney, formatNumber, t } from "./labels";
import type { StoredPlan } from "./types";

export type DocBlock =
  | { kind: "heading"; text: string }
  | { kind: "paragraphs"; text: string }
  | {
      kind: "table";
      caption?: string;
      headers: string[];
      rows: string[][];
      emphasizeLastRow?: boolean;
    };

export function buildDocument(plan: StoredPlan): DocBlock[] {
  const { input, financials: fin, sections } = plan;
  const lang = input.language;
  const L = t(lang);
  const m = formatMoney;
  const n = formatNumber;
  const na = L.notAvailable;

  const blocks: DocBlock[] = [];

  // 1. Loyiha pasporti
  blocks.push({ kind: "heading", text: L.passport });
  blocks.push({
    kind: "table",
    headers: [L.item, L.value],
    rows: [
      [L.company, input.companyName],
      [L.legalForm, input.legalForm],
      [L.industry, input.industry],
      [L.region, input.region],
      [L.projectName, input.projectName],
      [L.totalInvestment, `${m(fin.totalInvestment)}`],
      [L.ownFunds, `${m(fin.ownFunds)}`],
      [L.loanAmount, `${m(fin.loanAmount)}`],
      [L.interestRate, `${n(input.interestRate)}%`],
      [L.loanTerm, `${input.loanTermMonths} ${L.months}`],
      [L.gracePeriod, `${input.gracePeriodMonths} ${L.months}`],
      [L.implementationPeriod, `${input.implementationMonths} ${L.months}`],
      [L.jobsCreated, `${fin.jobsCreated}`],
    ],
  });

  const textSections: [string, string][] = [
    [L.companyOverview, sections.companyOverview],
    [L.projectDescription, sections.projectDescription],
    [L.productDescription, sections.productDescription],
    [L.marketAnalysis, sections.marketAnalysis],
    [L.marketingPlan, sections.marketingPlan],
    [L.operationalPlan, sections.operationalPlan],
    [L.organizationalPlan, sections.organizationalPlan],
  ];
  for (const [heading, text] of textSections) {
    blocks.push({ kind: "heading", text: heading });
    blocks.push({ kind: "paragraphs", text });
  }

  // 9. Investitsiya rejasi
  blocks.push({ kind: "heading", text: L.investmentPlan });
  blocks.push({ kind: "paragraphs", text: sections.investmentCommentary });
  blocks.push({
    kind: "table",
    caption: L.investmentTable,
    headers: [L.item, L.amount, L.share],
    rows: [
      ...fin.investmentItems.map((item) => [
        item.name,
        m(item.amount),
        fin.totalInvestment > 0
          ? n((item.amount / fin.totalInvestment) * 100)
          : "0",
      ]),
      [L.total, m(fin.totalInvestment), "100"],
    ],
    emphasizeLastRow: true,
  });
  blocks.push({
    kind: "table",
    caption: L.fundingSources,
    headers: [L.item, L.amount, L.share],
    rows: [
      [
        L.ownFunds,
        m(fin.ownFunds),
        fin.totalInvestment > 0
          ? n((fin.ownFunds / fin.totalInvestment) * 100)
          : "0",
      ],
      [
        L.loanAmount,
        m(fin.loanAmount),
        fin.totalInvestment > 0
          ? n((fin.loanAmount / fin.totalInvestment) * 100)
          : "0",
      ],
      [L.total, m(fin.ownFunds + fin.loanAmount), ""],
    ],
    emphasizeLastRow: true,
  });

  // 10. Moliyaviy reja
  blocks.push({ kind: "heading", text: L.financialPlan });
  blocks.push({ kind: "paragraphs", text: sections.financialCommentary });

  const yearHeaders = [
    L.indicator,
    ...fin.years.map((y) => `${y.year}-${L.year.toLowerCase()}`),
  ];
  const metricRows: [string, (y: (typeof fin.years)[number]) => string][] = [
    [L.volume, (y) => m(y.volume)],
    [L.revenue, (y) => m(y.revenue)],
    [L.variableCosts, (y) => m(y.variableCosts)],
    [L.fixedCosts, (y) => m(y.fixedCosts)],
    [L.payrollCosts, (y) => m(y.payrollCosts)],
    [L.depreciation, (y) => m(y.depreciation)],
    [L.ebit, (y) => m(y.ebit)],
    [L.interest, (y) => m(y.interest)],
    [L.profitBeforeTax, (y) => m(y.profitBeforeTax)],
    [L.tax, (y) => m(y.tax)],
    [L.netProfit, (y) => m(y.netProfit)],
    [L.freeCashFlow, (y) => m(y.freeCashFlow)],
    [L.debtService, (y) => m(y.debtService)],
    [L.dscr, (y) => (y.dscr === null ? "-" : n(y.dscr))],
  ];
  blocks.push({
    kind: "table",
    caption: L.financialForecast,
    headers: yearHeaders,
    rows: metricRows.map(([label, pick]) => [
      label,
      ...fin.years.map((y) => pick(y)),
    ]),
  });

  blocks.push({
    kind: "table",
    caption: L.loanTable,
    headers: [L.year, L.principalRepaid, L.interestPaid, L.totalPayment],
    rows: [
      ...fin.loanScheduleByYear.map((row) => [
        `${row.year}-${L.year.toLowerCase()}`,
        m(row.principal),
        m(row.interest),
        m(row.total),
      ]),
      [
        L.total,
        m(
          fin.loanScheduleByYear.reduce((s, r) => s + r.principal, 0)
        ),
        m(fin.loanScheduleByYear.reduce((s, r) => s + r.interest, 0)),
        m(fin.loanScheduleByYear.reduce((s, r) => s + r.total, 0)),
      ],
    ],
    emphasizeLastRow: true,
  });

  // 11. Samaradorlik
  blocks.push({ kind: "heading", text: L.efficiency });
  blocks.push({ kind: "paragraphs", text: sections.efficiencyCommentary });
  blocks.push({
    kind: "table",
    caption: L.efficiencyTable,
    headers: [L.indicator, L.value],
    rows: [
      [L.totalInvestment, m(fin.totalInvestment)],
      [L.discountRate, `${n(input.discountRate)}%`],
      [L.npv, m(fin.npv)],
      [L.irr, fin.irr === null ? na : `${n(fin.irr)}%`],
      [
        L.payback,
        fin.paybackPeriodYears === null
          ? na
          : `${n(fin.paybackPeriodYears)} ${L.years}`,
      ],
      [
        L.discountedPayback,
        fin.discountedPaybackYears === null
          ? na
          : `${n(fin.discountedPaybackYears)} ${L.years}`,
      ],
      [
        L.profitabilityIndex,
        fin.profitabilityIndex === null ? na : n(fin.profitabilityIndex),
      ],
      [
        L.breakEvenUnits,
        fin.breakEvenUnits === null
          ? na
          : `${m(fin.breakEvenUnits)} ${input.unitName}`,
      ],
      [
        L.breakEvenRevenue,
        fin.breakEvenRevenue === null ? na : m(fin.breakEvenRevenue),
      ],
      [L.monthlyPayment, m(fin.monthlyPayment)],
      [L.totalInterestPaid, m(fin.totalInterest)],
      [L.averageDscr, fin.averageDscr === null ? na : n(fin.averageDscr)],
      [L.minDscr, fin.minDscr === null ? na : n(fin.minDscr)],
      [L.jobsCreated, `${fin.jobsCreated}`],
    ],
  });

  // 12. Senariy va sezgirlik tahlili
  if (plan.analysis) {
    const a = plan.analysis;
    blocks.push({ kind: "heading", text: L.scenarioAnalysis });
    blocks.push({ kind: "paragraphs", text: L.scenarioNote });

    const scenarioLabel: Record<string, string> = {
      pessimistic: L.pessimistic,
      base: L.base,
      optimistic: L.optimistic,
    };
    blocks.push({
      kind: "table",
      caption: L.scenarioTable,
      headers: [
        L.scenario,
        L.revenueYear1,
        L.netProfitYear1,
        L.npv,
        L.irr,
        L.dscr,
      ],
      rows: a.scenarios.map((s) => [
        scenarioLabel[s.key] ?? s.key,
        m(s.revenueYear1),
        m(s.netProfitYear1),
        m(s.npv),
        s.irr === null ? na : `${n(s.irr)}%`,
        s.minDscr === null ? "-" : n(s.minDscr),
      ]),
    });

    const factorLabel: Record<string, string> = {
      unitPrice: L.factorUnitPrice,
      annualVolume: L.factorAnnualVolume,
      variableCostPerUnit: L.factorVariableCost,
      annualFixedCosts: L.factorFixedCosts,
      interestRate: L.factorInterestRate,
    };
    const deltaHeaders = a.deltas.map((d) => `${d > 0 ? "+" : ""}${d}%`);

    blocks.push({
      kind: "table",
      caption: L.sensitivityTable,
      headers: [L.factor, ...deltaHeaders],
      rows: a.sensitivity.map((row) => [
        factorLabel[row.factor] ?? row.factor,
        ...row.npv.map((v) => m(v)),
      ]),
    });

    blocks.push({
      kind: "table",
      caption: L.sensitivityDscrTable,
      headers: [L.factor, ...deltaHeaders],
      rows: a.sensitivity.map((row) => [
        factorLabel[row.factor] ?? row.factor,
        ...row.minDscr.map((v) => (v === null ? "-" : n(v))),
      ]),
    });

    blocks.push({
      kind: "table",
      caption: L.safetyTable,
      headers: [L.factor, L.safetyLimit, L.safetyBasis],
      rows: a.safetyMargins.map((margin) => [
        factorLabel[margin.factor] ?? margin.factor,
        margin.tolerancePercent === null
          ? L.noSafety
          : `${n(margin.tolerancePercent)}%`,
        margin.basis === "dscr" ? L.basisDscr : L.basisNpv,
      ]),
    });
  }

  // 13-14
  blocks.push({ kind: "heading", text: L.riskAnalysis });
  blocks.push({ kind: "paragraphs", text: sections.riskAnalysis });
  blocks.push({ kind: "heading", text: L.conclusion });
  blocks.push({ kind: "paragraphs", text: sections.conclusion });

  return blocks;
}

export function documentTitle(plan: StoredPlan): string {
  return t(plan.input.language).docTitle;
}

export function splitParagraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s*\n\s*/g, " ").trim())
    .filter((p) => p.length > 0);
}

export function fileBaseName(plan: StoredPlan): string {
  const slug = (plan.input.projectName || "teo")
    .toLowerCase()
    .replace(/[^a-z0-9а-яё\s-]/gi, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 60);
  return slug || "teo";
}
