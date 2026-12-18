import { DEPRECIATION_RATES, VAT_RATE, seasonShares } from "./finance";
import { formatMoney, formatNumber, t } from "./labels";
import { latinToCyrillic } from "./translit";
import type { ApplicantType, PlanImage, StoredPlan } from "./types";

export type DocBlock =
  | { kind: "heading"; text: string }
  /** Mundarija: sarlavhalar ro'yxati (sahifa raqamisiz). */
  | { kind: "contents"; items: string[] }
  | { kind: "paragraphs"; text: string }
  | { kind: "image"; image: PlanImage; caption: string }
  | {
      kind: "table";
      caption?: string;
      headers: string[];
      rows: string[][];
      emphasizeLastRow?: boolean;
    };

/** Hujjat kirill yozuvida chiqishi kerakmi (faqat o'zbek tili). */
export function isCyrillic(plan: StoredPlan): boolean {
  return plan.input.language === "uz" && plan.input.script === "cyrillic";
}

function blockToCyrillic(block: DocBlock): DocBlock {
  const c = latinToCyrillic;
  if (block.kind === "contents") {
    return { ...block, items: block.items.map(c) };
  }
  if (block.kind === "image") return { ...block, caption: c(block.caption) };
  if (block.kind === "table") {
    return {
      ...block,
      caption: block.caption ? c(block.caption) : block.caption,
      headers: block.headers.map(c),
      rows: block.rows.map((row) => row.map(c)),
    };
  }
  return { ...block, text: c(block.text) };
}

/** Hujjat bloklari; kirill tanlangan bo'lsa — o'girilgan holda. */
export function buildDocument(
  plan: StoredPlan,
  approval?: { by: string; at: string }
): DocBlock[] {
  const blocks = buildDocumentLatin(plan);
  if (approval) {
    const date = new Date(approval.at).toLocaleDateString("ru-RU", { timeZone: "Asia/Tashkent" });
    blocks.push({
      kind: "paragraphs",
      text: t(plan.input.language).expertApproved
        .replace("{name}", approval.by)
        .replace("{date}", date),
    });
  }
  return isCyrillic(plan) ? blocks.map(blockToCyrillic) : blocks;
}

function buildDocumentLatin(plan: StoredPlan): DocBlock[] {
  const { input, financials: fin, sections } = plan;
  const lang = input.language;
  const L = t(lang);
  const m = formatMoney;
  const n = formatNumber;
  const na = L.notAvailable;

  const blocks: DocBlock[] = [];
  // Sarlavhalar raqami avtomatik: bo'limlar soni rejaga qarab o'zgaradi
  // (eski rejalarda yangi matn bo'limlari yo'q).
  let headingNo = 0;
  const heading = (label: string) => {
    headingNo += 1;
    blocks.push({
      kind: "heading",
      text: `${headingNo}. ${label.replace(/^\d+\.\s*/, "")}`,
    });
  };
  const optionalText = (label: string, text?: string) => {
    if (!text || !text.trim()) return;
    heading(label);
    blocks.push({ kind: "paragraphs", text });
  };
  const applicant = applicantOf(input);
  const isPerson = applicant !== "company";

  // Rekvizitlar ixtiyoriy: bo'sh bo'lsa, qator chiqmaydi (eski rejalarda ham).
  const requisites: [string, string][] = (
    [
      [L.stir, input.stir ?? ""],
      [
        applicant === "entrepreneur" ? L.registrationEntrepreneur : L.registration,
        input.registration ?? "",
      ],
      [
        L.charterCapital,
        input.charterCapital ? m(input.charterCapital) : "",
      ],
      [L.founders, input.founders ?? ""],
      [L.director, input.director ?? ""],
      [L.bankDetails, input.bankDetails ?? ""],
    ] as [string, string][]
  ).filter(([, value]) => value.trim() !== "");

  const taxRegimeRow: [string, string][] = fin.taxRegime
    ? [
        [
          L.taxRegime,
          fin.taxRegime === "turnover"
            ? L.taxRegimeTurnover.replace("{rate}", n(input.turnoverTaxRate))
            : fin.taxRegime === "fixed"
              ? (input.fixedTaxMonthly ?? 0) > 0
                ? L.taxRegimeFixed.replace("{amount}", m(input.fixedTaxMonthly ?? 0))
                : L.taxRegimeExempt
              : L.taxRegimeGeneral
                .replace("{vat}", String(VAT_RATE))
                .replace("{profit}", n(input.taxRate)),
        ],
      ]
    : [];

  optionalText(L.executiveSummary, sections.executiveSummary);

  // Loyiha pasporti
  heading(L.passport);
  blocks.push({
    kind: "table",
    headers: [L.item, L.value],
    rows: [
      ...((isPerson
        ? [
            [L.personName, input.companyName],
            [
              L.applicantStatus,
              applicant === "entrepreneur" ? L.statusEntrepreneur : L.statusIndividual,
            ],
          ]
        : [
            [L.company, input.companyName],
            [L.legalForm, input.legalForm],
          ]) as [string, string][]),
      ...requisites,
      [L.industry, input.industry],
      [L.region, input.region],
      [L.projectName, input.projectName],
      [L.totalInvestment, `${m(fin.totalInvestment)}`],
      [L.ownFunds, `${m(fin.ownFunds)}`],
      [L.loanAmount, `${m(fin.loanAmount)}`],
      [L.interestRate, `${n(input.interestRate)}%`],
      [L.loanTerm, `${input.loanTermMonths} ${L.months}`],
      [L.gracePeriod, `${input.gracePeriodMonths} ${L.months}`],
      ...(fin.repaymentMethod
        ? [
            [
              L.repaymentMethod,
              fin.repaymentMethod === "differentiated"
                ? L.repaymentDifferentiated
                : L.repaymentAnnuity,
            ],
          ]
        : []),
      [L.implementationPeriod, `${input.implementationMonths} ${L.months}`],
      [L.jobsCreated, `${fin.jobsCreated}`],
      ...taxRegimeRow,
    ],
  });

  optionalText(isPerson ? L.companyOverviewPerson : L.companyOverview, sections.companyOverview);
  optionalText(L.projectDescription, sections.projectDescription);
  (plan.images ?? []).forEach((image, i) => {
    // AI rasm haqiqiy surat deb tushunilmasligi uchun izohda doim aytiladi.
    const text = image.caption || (image.source === "ai" ? "" : L.imageUpload);
    const label = image.source === "ai" ? [text, L.imageAi].filter(Boolean).join(". ") : text;
    blocks.push({ kind: "image", image, caption: `${L.imageNo.replace("{n}", String(i + 1))} ${label}` });
  });
  optionalText(L.productDescription, sections.productDescription);
  optionalText(L.marketAnalysis, sections.marketAnalysis);
  optionalText(L.swotAnalysis, sections.swotAnalysis);

  // Marketing rejasi + 1-yil oylik sotuv rejasi (mavsumiylik bo'yicha)
  optionalText(L.marketingPlan, sections.marketingPlan);
  const y1 = fin.years[0];
  if (y1) {
    const shares = seasonShares(input.seasonality);
    // Yaxlitlangan oylik qiymatlar yig'indisi yillik jamiga aynan teng bo'lishi
    // uchun jamlangan qiymat yaxlitlanadi va farqi olinadi.
    const split = (total: number) => {
      let cum = 0;
      let prev = 0;
      return shares.map((share) => {
        cum += total * share;
        const rounded = Math.round(cum);
        const part = rounded - prev;
        prev = rounded;
        return part;
      });
    };
    const vols = split(y1.volume);
    const revs = split(y1.revenue);
    blocks.push({
      kind: "table",
      caption: `${L.monthlySalesTable} (${input.unitName}, ${L.currency})`,
      headers: [
        L.month,
        L.salesShare,
        L.salesVolume,
        fin.vatExcluded ? L.revenueNet : L.revenue,
      ],
      rows: [
        ...shares.map((share, i) => [
          `${i + 1}`,
          n(Math.round(share * 1000) / 10),
          m(vols[i]),
          m(revs[i]),
        ]),
        [L.total, "100", m(Math.round(y1.volume)), m(Math.round(y1.revenue))],
      ],
      emphasizeLastRow: true,
    });
  }

  // Ishlab chiqarish rejasi + energiya resurslari
  optionalText(L.operationalPlan, sections.operationalPlan);
  const energy: [string, number, number][] = (
    [
      [L.electricity, input.electricityKwh ?? 0, input.electricityPrice ?? 0],
      [L.water, input.waterM3 ?? 0, input.waterPrice ?? 0],
      [L.gas, input.gasM3 ?? 0, input.gasPrice ?? 0],
    ] as [string, number, number][]
  ).filter(([, qty, price]) => qty > 0 && price > 0);
  if (energy.length > 0) {
    blocks.push({
      kind: "table",
      caption: L.energyTable,
      headers: [L.resource, L.quantity, L.unitPriceCol, L.amount],
      rows: [
        ...energy.map(([name, qty, price]) => [name, m(qty), n(price), m(qty * price)]),
        [L.total, "", "", m(energy.reduce((s, [, q, p]) => s + q * p, 0))],
      ],
      emphasizeLastRow: true,
    });
    if (fin.vatExcluded) blocks.push({ kind: "paragraphs", text: L.energyNoteVat });
  }

  // Tashkiliy reja + ish o'rinlari va mehnat haqi fondi
  optionalText(L.organizationalPlan, sections.organizationalPlan);
  if (input.newEmployees > 0 && input.averageSalary > 0) {
    const monthly = input.newEmployees * input.averageSalary;
    blocks.push({
      kind: "table",
      caption: L.staffTable,
      headers: [L.indicator, L.value],
      rows: [
        [L.newJobs, `${input.newEmployees}`],
        [L.avgSalary, m(input.averageSalary)],
        [L.monthlyPayroll, m(monthly)],
        [L.annualPayroll, m(monthly * 12)],
        ...((y1?.socialTax ?? 0) > 0
          ? [[L.socialTaxYear1, m(y1?.socialTax ?? 0)]]
          : []),
      ],
    });
  }

  optionalText(L.implementationPlan, sections.implementationPlan);
  optionalText(L.legalFramework, sections.legalFramework);

  // Investitsiya rejasi
  heading(L.investmentPlan);
  blocks.push({ kind: "paragraphs", text: sections.investmentCommentary });
  // Turi faqat yangi rejalarda bor — eskilarida ustun ko'rsatilmaydi.
  const hasCategories = fin.investmentItems.some((item) => item.category);
  const categoryLabel: Record<string, string> = {
    building: L.catBuilding,
    equipment: L.catEquipment,
    other: L.catOther,
    working: L.catWorking,
  };
  blocks.push({
    kind: "table",
    caption: L.investmentTable,
    headers: hasCategories
      ? [L.item, L.category, L.amount, L.share]
      : [L.item, L.amount, L.share],
    rows: [
      ...fin.investmentItems.map((item) => {
        const share =
          fin.totalInvestment > 0
            ? n((item.amount / fin.totalInvestment) * 100)
            : "0";
        return hasCategories
          ? [
              item.name,
              categoryLabel[item.category ?? "equipment"],
              m(item.amount),
              share,
            ]
          : [item.name, m(item.amount), share];
      }),
      hasCategories
        ? [L.total, "", m(fin.totalInvestment), "100"]
        : [L.total, m(fin.totalInvestment), "100"],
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

  // Amortizatsiya — finance.ts dagi algoritm bilan bir xil (to'g'ri chiziqli,
  // qoldiq qiymatdan oshmaydi), shuning uchun jami prognoz jadvaliga teng.
  const depAssets = fin.investmentItems.filter(
    (item) => DEPRECIATION_RATES[item.category ?? "equipment"] > 0 && item.amount > 0
  );
  if (depAssets.length > 0 && fin.years.length > 0) {
    const perAsset = depAssets.map((item) => {
      const rate = DEPRECIATION_RATES[item.category ?? "equipment"];
      let remaining = item.amount;
      const annual = (item.amount * rate) / 100;
      const byYear = fin.years.map(() => {
        const amount = Math.min(annual, remaining);
        remaining -= amount;
        return amount;
      });
      return { item, rate, byYear };
    });
    blocks.push({
      kind: "table",
      caption: L.depreciationTable,
      headers: [
        L.asset,
        L.assetValue,
        L.depRate,
        ...fin.years.map((y) => `${y.year}-${L.year.toLowerCase()}`),
      ],
      rows: [
        ...perAsset.map(({ item, rate, byYear }) => [
          item.name,
          m(item.amount),
          n(rate),
          ...byYear.map((v) => m(v)),
        ]),
        [
          L.total,
          m(depAssets.reduce((sum, item) => sum + item.amount, 0)),
          "",
          ...fin.years.map((y) => m(y.depreciation)),
        ],
      ],
      emphasizeLastRow: true,
    });
  }

  const collateral = (input.collateralItems ?? []).filter((c) => (c.value ?? 0) > 0);
  if (collateral.length > 0) {
    const totalCollateral = collateral.reduce((sum, c) => sum + c.value, 0);
    blocks.push({
      kind: "table",
      caption: L.collateralTable,
      headers: [L.collateralType, L.collateralDesc, L.collateralValue],
      rows: [
        ...collateral.map((c) => [c.type, c.description || "", m(c.value)]),
        [L.total, "", m(totalCollateral)],
        ...(fin.loanAmount > 0
          ? [[L.collateralCoverage, "", n((totalCollateral / fin.loanAmount) * 100)]]
          : []),
      ],
    });
  }

  // Moliyaviy reja
  heading(L.financialPlan);
  blocks.push({ kind: "paragraphs", text: sections.financialCommentary });

  const yearHeaders = [
    L.indicator,
    ...fin.years.map((y) => `${y.year}-${L.year.toLowerCase()}`),
  ];
  type Year = (typeof fin.years)[number];
  // Yangi xarajat qatorlari faqat qiymati bor bo'lsa chiqadi (eski rejalar o'zgarmaydi).
  const optionalRow = (
    label: string,
    pick: (y: Year) => number | undefined
  ): [string, (y: Year) => string][] =>
    fin.years.some((y) => (pick(y) ?? 0) !== 0)
      ? [[label, (y) => m(pick(y) ?? 0)]]
      : [];
  const metricRows: [string, (y: Year) => string][] = [
    [L.volume, (y) => m(y.volume)],
    [fin.vatExcluded ? L.revenueNet : L.revenue, (y) => m(y.revenue)],
    [L.variableCosts, (y) => m(y.variableCosts)],
    ...optionalRow(L.energyCosts, (y) => y.energyCosts),
    [L.fixedCosts, (y) => m(y.fixedCosts)],
    [L.payrollCosts, (y) => m(y.payrollCosts)],
    ...optionalRow(L.socialTax, (y) => y.socialTax),
    ...optionalRow(L.otherCosts, (y) => y.otherCosts),
    ...optionalRow(L.propertyTax, (y) => y.propertyTax),
    ...optionalRow(L.turnoverTax, (y) => y.turnoverTax),
    ...optionalRow(L.fixedTax, (y) => y.fixedTax),
    [L.depreciation, (y) => m(y.depreciation)],
    [L.ebit, (y) => m(y.ebit)],
    [L.interest, (y) => m(y.interest)],
    [L.profitBeforeTax, (y) => m(y.profitBeforeTax)],
    ...(fin.taxRegime === "turnover" || fin.taxRegime === "fixed"
      ? []
      : ([[L.tax, (y) => m(y.tax)]] as [string, (y: Year) => string][])),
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

  if (fin.otherCostItems && fin.otherCostItems.length > 0) {
    const items = fin.otherCostItems;
    blocks.push({
      kind: "table",
      caption: L.otherCostsTable,
      headers: [L.item, L.normBase, L.normRate, L.amount],
      rows: [
        ...items.map((item) => [
          L[`norm_${item.key}`] ?? item.key,
          m(item.base),
          n(item.ratePercent),
          m(item.amount),
        ]),
        [L.total, "", "", m(items.reduce((s, item) => s + item.amount, 0))],
      ],
      emphasizeLastRow: true,
    });
  }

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

  if (fin.loanAmount > 0 && fin.loanSchedule.length > 0) {
    blocks.push({
      kind: "table",
      caption: L.loanMonthlyTable,
      headers: [
        L.month,
        L.openingBalance,
        L.totalPayment,
        L.interestPaid,
        L.principalRepaid,
        L.closingBalance,
      ],
      rows: [
        ...fin.loanSchedule.map((r) => [
          `${r.month}`,
          m(r.openingBalance),
          m(r.payment),
          m(r.interest),
          m(r.principal),
          m(r.closingBalance),
        ]),
        [
          L.total,
          "",
          m(fin.loanSchedule.reduce((sum, r) => sum + r.payment, 0)),
          m(fin.loanSchedule.reduce((sum, r) => sum + r.interest, 0)),
          m(fin.loanSchedule.reduce((sum, r) => sum + r.principal, 0)),
          "",
        ],
      ],
      emphasizeLastRow: true,
    });
  }

  // 1-yil oylik pul oqimi (eski rejalarda yo'q)
  if (fin.monthlyCashFlow && fin.monthlyCashFlow.length > 0) {
    const months = fin.monthlyCashFlow;
    const sum = (pick: (r: (typeof months)[number]) => number) =>
      m(months.reduce((s, r) => s + pick(r), 0));
    blocks.push({
      kind: "table",
      caption: L.monthlyCashTable,
      headers: [
        L.month,
        L.inflow,
        L.operatingOutflow,
        L.debtPayment,
        L.netCash,
        L.closingCash,
      ],
      rows: [
        ...months.map((r) => [
          `${r.month}`,
          m(r.inflow),
          m(r.operatingOutflow),
          m(r.debtPayment),
          m(r.net),
          m(r.closingCash),
        ]),
        [
          L.total,
          sum((r) => r.inflow),
          sum((r) => r.operatingOutflow),
          sum((r) => r.debtPayment),
          sum((r) => r.net),
          m(months[months.length - 1].closingCash),
        ],
      ],
      emphasizeLastRow: true,
    });
    blocks.push({ kind: "paragraphs", text: L.monthlyCashNote });
  }

  // Yillar bo'yicha pul oqimi: NPV va qoplanish muddati shu qatordan hisoblanadi.
  if (fin.years.length > 0) {
    let cum = -fin.totalInvestment;
    const cumulative = fin.years.map((y) => (cum += y.freeCashFlow));
    blocks.push({
      kind: "table",
      caption: L.cashFlowTable,
      headers: [
        L.indicator,
        L.yearZero,
        ...fin.years.map((y) => `${y.year}-${L.year.toLowerCase()}`),
      ],
      rows: [
        [L.investmentOutflow, m(-fin.totalInvestment), ...fin.years.map(() => "")],
        [L.netProfit, "", ...fin.years.map((y) => m(y.netProfit))],
        [L.depreciation, "", ...fin.years.map((y) => m(y.depreciation))],
        [L.freeCashFlow, m(-fin.totalInvestment), ...fin.years.map((y) => m(y.freeCashFlow))],
        [L.cumulativeFcf, m(-fin.totalInvestment), ...cumulative.map((v) => m(v))],
      ],
      emphasizeLastRow: true,
    });
  }

  // Samaradorlik
  heading(L.efficiency);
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
      [
        fin.repaymentMethod === "differentiated"
          ? L.monthlyPaymentFirst
          : L.monthlyPayment,
        m(fin.monthlyPayment),
      ],
      ...((fin.capitalizedInterest ?? 0) > 0
        ? [[L.graceInterestCapitalized, m(fin.capitalizedInterest ?? 0)]]
        : []),
      [L.totalInterestPaid, m(fin.totalInterest)],
      [L.averageDscr, fin.averageDscr === null ? na : n(fin.averageDscr)],
      [L.minDscr, fin.minDscr === null ? na : n(fin.minDscr)],
      [L.jobsCreated, `${fin.jobsCreated}`],
    ],
  });

  // 12. Senariy va sezgirlik tahlili
  if (plan.analysis) {
    const a = plan.analysis;
    heading(L.scenarioAnalysis);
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
  heading(L.riskAnalysis);
  blocks.push({ kind: "paragraphs", text: sections.riskAnalysis });
  optionalText(L.socialImpact, sections.socialImpact);
  heading(L.conclusion);
  blocks.push({ kind: "paragraphs", text: sections.conclusion });

  // Mundarija — hujjat boshida, barcha raqamlangan sarlavhalar ro'yxati.
  const toc = blocks
    .filter((b): b is { kind: "heading"; text: string } => b.kind === "heading")
    .map((b) => b.text);
  blocks.unshift(
    { kind: "heading", text: L.contents },
    { kind: "contents", items: toc }
  );

  return blocks;
}

export function documentTitle(plan: StoredPlan): string {
  const title = t(plan.input.language).docTitle;
  return isCyrillic(plan) ? latinToCyrillic(title) : title;
}

/** Orginfo va qo'lda kiritilgan matndagi ` ‘ ’ ʻ ʼ belgilarini oddiy apostrofga keltiradi. */
export function normalizeApostrophes(text: string): string {
  return text.replace(/[`‘’ʻʼ]/g, "'");
}

const notLetter = (x: string) => `(?<![\\p{L}])(?:${x})(?![\\p{L}])`;

// To'liq yoki qisqa tashkiliy-huquqiy shakl → qisqa yozuv (uz / ru).
const LEGAL_FORMS: { re: RegExp; uz: string; ru: string; person?: boolean }[] = [
  { re: new RegExp(notLetter("mas'uliyati\\s+cheklangan\\s+jamiyati?|общество\\s+с\\s+ограниченной\\s+ответственностью|MChJ|ООО"), "iu"), uz: "MChJ", ru: "ООО" },
  { re: new RegExp(notLetter("aksiyadorlik\\s+jamiyati?|акционерное\\s+общество|AJ|АО"), "iu"), uz: "AJ", ru: "АО" },
  { re: new RegExp(notLetter("xususiy\\s+korxona(?:si)?|частное\\s+предприятие|XK|ЧП"), "iu"), uz: "XK", ru: "ЧП" },
  { re: new RegExp(notLetter("oilaviy\\s+korxona(?:si)?|семейное\\s+предприятие"), "iu"), uz: "OK", ru: "СП" },
  { re: new RegExp(notLetter("fermer\\s+xo'jaligi|фермерское\\s+хозяйство|FX"), "iu"), uz: "FX", ru: "ФХ" },
  { re: new RegExp(notLetter("dehqon\\s+xo'jaligi|дехканское\\s+хозяйство"), "iu"), uz: "DX", ru: "ДХ" },
  { re: new RegExp(notLetter("yakka\\s+tartibdagi\\s+tadbirkor|индивидуальный\\s+предприниматель|YTT|ИП"), "iu"), uz: "YTT", ru: "ИП", person: true },
];

function findForm(text: string) {
  return LEGAL_FORMS.find((f) => f.re.test(text));
}

/** Yakka tartibdagi tadbirkor (shaxs) bo'lsa true. */
/** Arizachi turi; eski rejalarda shakl nomidan aniqlanadi. */
export function applicantOf(input: {
  applicantType?: ApplicantType;
  legalForm?: string;
  companyName?: string;
}): ApplicantType {
  if (input.applicantType) return input.applicantType;
  return isEntrepreneur(input.legalForm || "", input.companyName || "")
    ? "entrepreneur"
    : "company";
}

export function isEntrepreneur(legalForm: string, companyName = ""): boolean {
  const form = findForm(normalizeApostrophes(legalForm)) ?? findForm(normalizeApostrophes(companyName));
  return form?.person === true;
}

/**
 * Muqova uchun qisqa nom: '"IT CENTER" mas'uliyati cheklangan jamiyati' + "MChJ"
 * → «IT CENTER» MChJ (rus tilida: ООО «IT CENTER»). Shakl takrorlanmaydi.
 */
export function shortCompanyName(name: string, legalForm: string, lang: string): string {
  let core = normalizeApostrophes(name).trim();
  const inName = findForm(core);
  if (inName) core = core.replace(inName.re, " ");
  core = core
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^["'«“„]+|["'»”]+$/g, "")
    .trim();
  const form = inName ?? findForm(normalizeApostrophes(legalForm));
  if (!core) return name.trim();
  const quoted = `«${core}»`;
  if (!form) return legalForm.trim() ? `${quoted} ${legalForm.trim()}` : quoted;
  return lang === "ru" ? `${form.ru} ${quoted}` : `${quoted} ${form.uz}`;
}

function titleCase(word: string): string {
  const letters = word.replace(/[^\p{L}]/gu, "");
  if (!letters || letters !== letters.toUpperCase()) return word;
  const lower = word.toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

const PATRONYMIC_SUFFIX = /^(o'g'li|o'gli|og'li|ogli|ugli|qizi|kizi|оглы|угли|ўғли|кизи|қизи)$/i;
const SURNAME_END = /(ov|ev|yev|ova|eva|yeva|in|ina|ов|ев|ова|ева|ин|ина|ий|ая)$/i;

function initial(word: string): string {
  const w = titleCase(word);
  const two = w.match(/^(Sh|Ch|O'|G'|Ng)/i);
  return `${two ? two[0].charAt(0).toUpperCase() + two[0].slice(1).toLowerCase() : w.charAt(0).toUpperCase()}.`;
}

/**
 * "MUHAMMADIYEV ALI VALI O'G'LI" → "A.V. Muhammadiyev" (imzo qatori uchun).
 * Ism birinchi yozilgan bo'lsa ("Ali Karimov") ham to'g'ri ishlaydi.
 */
export function shortPersonName(full: string): string {
  const tokens = normalizeApostrophes(full).trim().split(/\s+/).filter(Boolean);
  while (tokens.length > 2 && PATRONYMIC_SUFFIX.test(tokens[tokens.length - 1])) tokens.pop();
  if (tokens.length < 2) return tokens.map(titleCase).join(" ");
  let surname = tokens[0];
  let given = tokens.slice(1, 3);
  if (!SURNAME_END.test(tokens[0]) && SURNAME_END.test(tokens[1])) {
    surname = tokens[1];
    given = [tokens[0], ...tokens.slice(2, 3)];
  }
  return `${given.map(initial).join("")} ${titleCase(surname)}`;
}

/** "Surxondaryo viloyati, Sherobod tumani, ..." → "Sherobod". */
export function shortPlace(region: string): string {
  const parts = normalizeApostrophes(region)
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  const pick =
    parts.find((p) => /(^|\s)(shahri|shahar)(\s|$)|город|(^|\s)г\./i.test(p)) ??
    parts.find((p) => /(^|\s)tumani(\s|$)|район/i.test(p)) ??
    parts[0] ??
    "";
  return pick
    .replace(/(^|\s)(shahri|shahar|tumani|viloyati)(?=\s|$)/gi, " ")
    .replace(/(город|район|область)/gi, " ")
    .replace(/(^|\s)г\.\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export interface CoverInfo {
  /** "TASDIQLAYMAN" bloki (o'ng yuqori). */
  approve: string;
  /** Imzo chizig'i ustidagi qatorlar: tashkilot va lavozim. */
  approverLines: string[];
  /** Imzo chizig'i yonidagi qisqa F.I.Sh. ("A.V. Karimov"). */
  signName: string;
  dateLine: string;
  /** "M.O'." — muhr o'rni. */
  stamp: string;
  title: string;
  subtitle: string;
  project: string;
  /** Muqovadagi qisqa ma'lumotlar: [yorliq, qiymat]. */
  details: [string, string][];
  /** Pastki qator: "Termiz — 2026". */
  place: string;
}

/** Word, PDF va sayt uchun yagona muqova ma'lumoti. */
export function coverInfo(plan: StoredPlan): CoverInfo {
  const info = coverInfoLatin(plan);
  if (!isCyrillic(plan)) return info;
  const c = latinToCyrillic;
  return {
    approve: c(info.approve),
    approverLines: info.approverLines.map(c),
    signName: c(info.signName),
    dateLine: c(info.dateLine),
    stamp: c(info.stamp),
    title: c(info.title),
    subtitle: c(info.subtitle),
    project: c(info.project),
    details: info.details.map(([k, v]) => [c(k), c(v)] as [string, string]),
    place: c(info.place),
  };
}

function coverInfoLatin(plan: StoredPlan): CoverInfo {
  const { input, financials: fin } = plan;
  const lang = input.language;
  const L = t(lang);
  const year = String(new Date(plan.createdAt).getFullYear());
  const applicant = applicantOf(input);
  const person = applicant !== "company";
  const company = shortCompanyName(input.companyName || "", input.legalForm || "", lang);
  const signer = (input.director || "").trim() || (person ? input.companyName || "" : "");
  const signName = signer ? shortPersonName(signer) : "";

  // Jismoniy shaxsda tasdiqlovchi tashkilot yo'q — blok chiqmaydi.
  const approverLines = person
    ? applicant === "individual"
      ? []
      : [L.coverEntrepreneur]
    : lang === "ru"
      ? [L.coverDirector, company]
      : [company, L.coverDirectorOf];

  const money = (v: number) => `${formatMoney(v)} ${L.currency}`;
  const fullName = normalizeApostrophes(input.companyName || "").trim();
  const initiator =
    applicant === "individual"
      ? `${fullName}, ${L.coverIndividual}`
      : person
        ? `${L.coverEntrepreneur} ${fullName}`
        : company;
  const details: [string, string][] = [
    [L.coverInitiator, initiator],
    [L.totalInvestment, money(fin.totalInvestment)],
  ];
  if (fin.loanAmount > 0) details.push([L.loanAmount, money(fin.loanAmount)]);
  const region = normalizeApostrophes(input.region || "").trim();
  if (region) details.push([L.region, region]);

  const project = normalizeApostrophes(input.projectName || "")
    .trim()
    .replace(/^["'«“„]+|["'»”]+$/g, "");
  const place = region ? shortPlace(region) : "";

  return {
    approve: applicant === "individual" ? "" : L.coverApprove,
    approverLines,
    signName,
    dateLine: L.coverDateLine.replace("{year}", year),
    stamp: applicant === "company" ? L.coverStamp : "",
    title: L.coverTitle,
    subtitle: L.coverSubtitle,
    project: `«${project}»`,
    details,
    place: place ? L.coverPlace.replace("{place}", place).replace("{year}", year) : year,
  };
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
