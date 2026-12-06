import { THRESHOLDS } from "./bank-rules";
import { calculateFinancials } from "./finance";
import { formatMoney, formatNumber } from "./labels";
import type { DscrFix, Financials, PlanInput } from "./types";

const METHOD_LABEL: Record<string, string> = {
  annuity: "annuitet (teng to'lov)",
  differentiated: "differensial (asosiy qarz teng ulushda)",
};

/** Taklifni o'qiladigan matnga aylantiradi. */
export function describeFix(fix: DscrFix): string {
  const from = Number(fix.from);
  const to = Number(fix.to);
  const pct = from > 0 ? ((to - from) / from) * 100 : 0;
  switch (fix.kind) {
    case "loanTerm":
      return `Kredit muddatini ${from} oydan ${to} oyga uzaytiring`;
    case "gracePeriod":
      return `Imtiyozli davrni ${from} oydan ${to} oyga uzaytiring`;
    case "repaymentMethod":
      return `To'lov usulini ${METHOD_LABEL[String(fix.to)]} ga o'zgartiring`;
    case "unitPrice":
      return `Narxni ${formatMoney(from)} dan ${formatMoney(to)} so'mga ko'taring (+${formatNumber(pct)}%)`;
    case "annualVolume":
      return `Yillik hajmni ${formatMoney(from)} dan ${formatMoney(to)} ga oshiring (+${formatNumber(pct)}%)`;
    case "loanAmount":
      return `Kreditni ${formatMoney(to)} so'mgacha kamaytiring, farqni (${formatMoney(from - to)} so'm) o'z mablag'ingizdan qoplang`;
  }
}

/** Taklifni kiritmaga qo'llaydi (Wizard'dagi "Qo'llash" tugmasi uchun). */
export function applyFix(input: PlanInput, fix: DscrFix): PlanInput {
  switch (fix.kind) {
    case "loanTerm":
      return { ...input, loanTermMonths: Number(fix.to) };
    case "gracePeriod":
      return { ...input, gracePeriodMonths: Number(fix.to) };
    case "repaymentMethod":
      return {
        ...input,
        repaymentMethod: fix.to === "differentiated" ? "differentiated" : "annuity",
      };
    case "unitPrice":
      return { ...input, unitPrice: Number(fix.to) };
    case "annualVolume":
      return { ...input, annualVolume: Number(fix.to) };
    case "loanAmount": {
      const to = Number(fix.to);
      return {
        ...input,
        loanAmount: to,
        ownFunds: input.ownFunds + (input.loanAmount - to),
      };
    }
  }
}

/**
 * Minimal DSCR bank chegarasidan past bo'lsa, uni chegaraga yetkazadigan
 * eng kichik o'zgarishlarni topadi — har bir omil alohida, qolganlari o'zgarmagan.
 * Hammasi kodda hisoblanadi (AI emas), shuning uchun raqamlar aniq.
 */

const TARGET = THRESHOLDS.minDscr;

function cashOk(fin: Financials): boolean {
  return (fin.monthlyCashFlow ?? []).every((m) => m.closingCash >= 0);
}

function evaluate(input: PlanInput): { ok: boolean; fin: Financials } | null {
  try {
    const fin = calculateFinancials(input);
    // Kredit to'lovi bo'lmasa (minDscr null) — qoplash muammosi ham yo'q.
    return { ok: fin.minDscr === null || fin.minDscr >= TARGET, fin };
  } catch {
    return null;
  }
}

/** Qiymatga mos "chiroyli" qadam: 45 000 → 100, 1 400 000 000 → 10 000 000. */
function niceStep(value: number): number {
  if (value <= 0) return 1;
  return Math.max(Math.pow(10, Math.floor(Math.log10(value)) - 2), 1);
}

/**
 * [from, limit] oralig'ida shartni qanoatlantiradigan eng yaqin qiymatni topadi.
 * `make` yangi kiritmani yasaydi. Chegarada ham shart bajarilmasa — null.
 */
function bisect(
  from: number,
  limit: number,
  make: (v: number) => PlanInput
): { value: number; fin: Financials } | null {
  const atLimit = evaluate(make(limit));
  if (!atLimit?.ok) return null;
  let good = limit;
  let bad = from;
  for (let i = 0; i < 30; i++) {
    const mid = (good + bad) / 2;
    if (evaluate(make(mid))?.ok) good = mid;
    else bad = mid;
  }
  // Yumaloqlash — yaxshi tomonga.
  const step = niceStep(Math.abs(from) || Math.abs(limit));
  const rounded =
    limit > from ? Math.ceil(good / step) * step : Math.floor(good / step) * step;
  const final = evaluate(make(rounded));
  if (!final?.ok) return { value: good, fin: evaluate(make(good))!.fin };
  return { value: rounded, fin: final.fin };
}

export function suggestDscrFixes(input: PlanInput): DscrFix[] {
  const base = evaluate(input);
  if (!base || base.fin.minDscr === null || base.ok) return [];

  const fixes: DscrFix[] = [];
  const push = (
    kind: DscrFix["kind"],
    from: number | string,
    to: number | string,
    fin: Financials
  ) =>
    fixes.push({
      kind,
      from,
      to,
      minDscr: fin.minDscr ?? TARGET,
      cashOk: cashOk(fin),
    });

  // 1. Kredit muddatini uzaytirish (6 oylik qadam, 10 yilgacha)
  for (let term = input.loanTermMonths + 6; term <= 120; term += 6) {
    const r = evaluate({ ...input, loanTermMonths: term });
    if (r?.ok) {
      push("loanTerm", input.loanTermMonths, term, r.fin);
      break;
    }
  }

  // 2. Imtiyozli davrni uzaytirish (3 oylik qadam, 24 oygacha)
  const maxGrace = Math.min(24, input.loanTermMonths - 6);
  for (let g = input.gracePeriodMonths + 3; g <= maxGrace; g += 3) {
    const r = evaluate({ ...input, gracePeriodMonths: g });
    if (r?.ok) {
      push("gracePeriod", input.gracePeriodMonths, g, r.fin);
      break;
    }
  }

  // 3. To'lov usulini almashtirish
  const otherMethod =
    (input.repaymentMethod ?? "annuity") === "annuity"
      ? "differentiated"
      : "annuity";
  const method = evaluate({ ...input, repaymentMethod: otherMethod });
  if (method?.ok) {
    push("repaymentMethod", input.repaymentMethod ?? "annuity", otherMethod, method.fin);
  }

  // 4. Narxni oshirish (50% gacha)
  const price = bisect(input.unitPrice, input.unitPrice * 1.5, (v) => ({
    ...input,
    unitPrice: v,
  }));
  if (price) push("unitPrice", input.unitPrice, price.value, price.fin);

  // 5. Hajmni oshirish (50% gacha)
  const volume = bisect(input.annualVolume, input.annualVolume * 1.5, (v) => ({
    ...input,
    annualVolume: v,
  }));
  if (volume) push("annualVolume", input.annualVolume, volume.value, volume.fin);

  // 6. Kreditni kamaytirish — farq o'z mablag'idan qoplanadi
  if (input.loanAmount > 0) {
    const loan = bisect(input.loanAmount, 0, (v) => ({
      ...input,
      loanAmount: v,
      ownFunds: input.ownFunds + (input.loanAmount - v),
    }));
    if (loan && loan.value > 0)
      push("loanAmount", input.loanAmount, loan.value, loan.fin);
  }

  return fixes;
}
