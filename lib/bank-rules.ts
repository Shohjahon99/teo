import type { Financials, PlanInput, RuleLevel, RuleResult } from "./types";

/**
 * Chegaralar O'zbekiston banklarida keng tarqalgan amaliyotga asoslangan,
 * ammo har bir bank o'z talabini qo'yadi — shuning uchun ular shu yerda
 * ochiq ko'rsatilgan va zarur bo'lsa o'zgartirilishi mumkin.
 */
export const THRESHOLDS = {
  minOwnFundsShare: 25, // loyiha qiymatiga nisbatan o'z mablag'i, %
  minDscr: 1.2,
  warnDscr: 1.3,
  minCollateralCoverage: 125, // kredit summasiga nisbatan garov bahosi, %
};

function pct(part: number, whole: number): number {
  return whole > 0 ? (part / whole) * 100 : 0;
}

function fmt(value: number, digits = 1): string {
  return value
    .toFixed(digits)
    .replace(/\.0+$/, "")
    .replace(".", ",");
}

export function checkBankReadiness(
  input: PlanInput,
  fin: Financials
): RuleResult[] {
  const results: RuleResult[] = [];
  const ownShare = pct(fin.ownFunds, fin.totalInvestment);
  const fundingTotal = fin.ownFunds + fin.loanAmount;

  // 1. Moliyalashtirish manbalari investitsiyaga teng bo'lishi kerak
  const gap = Math.round(fundingTotal - fin.totalInvestment);
  results.push(
    gap === 0
      ? {
          id: "funding-balance",
          level: "ok",
          title: "Moliyalashtirish balansi",
          detail: "Manbalar loyiha qiymatiga to'liq mos keladi.",
        }
      : {
          id: "funding-balance",
          level: "fail",
          title: "Moliyalashtirish balansi buzilgan",
          detail:
            gap > 0
              ? `Manbalar loyiha qiymatidan ${fmt(gap, 0)} so'mga ko'p. Summalarni tenglashtiring.`
              : `Manbalar loyiha qiymatidan ${fmt(-gap, 0)} so'mga kam. Yetishmayotgan qismni ko'rsating.`,
        }
  );

  // 2. O'z mablag'i ulushi
  results.push(
    ownShare >= THRESHOLDS.minOwnFundsShare
      ? {
          id: "own-funds",
          level: "ok",
          title: "O'z mablag'i ulushi",
          detail: `${fmt(ownShare)}% — ko'p banklar talab qiladigan ${THRESHOLDS.minOwnFundsShare}% chegarasidan yuqori.`,
        }
      : {
          id: "own-funds",
          level: "warn",
          title: "O'z mablag'i ulushi past",
          detail: `${fmt(ownShare)}% — ko'p banklar kamida ${THRESHOLDS.minOwnFundsShare}% talab qiladi. O'z hissangizni oshirish yoki loyiha hajmini kamaytirishni ko'rib chiqing.`,
        }
  );

  // 3. DSCR — kredit xizmatini qoplash
  if (fin.minDscr !== null) {
    const level: RuleLevel =
      fin.minDscr >= THRESHOLDS.warnDscr
        ? "ok"
        : fin.minDscr >= THRESHOLDS.minDscr
          ? "warn"
          : "fail";
    results.push({
      id: "dscr",
      level,
      title:
        level === "ok"
          ? "Kredit to'lash qobiliyati yetarli"
          : level === "warn"
            ? "Kredit to'lash qobiliyati chegaraviy"
            : "Kredit to'lash qobiliyati yetarli emas",
      detail:
        level === "ok"
          ? `Minimal DSCR ${fmt(fin.minDscr, 2)} — barcha yillarda to'lovlar qoplanadi.`
          : `Minimal DSCR ${fmt(fin.minDscr, 2)}, tavsiya etilgan chegara ${fmt(THRESHOLDS.minDscr, 2)}. Kredit muddatini uzaytirish yoki imtiyozli davrni oshirish yordam berishi mumkin.`,
    });
  }

  // 4. NPV
  results.push(
    fin.npv > 0
      ? {
          id: "npv",
          level: "ok",
          title: "NPV musbat",
          detail: `Loyiha ${fmt(input.discountRate)}% diskont stavkasida qiymat yaratadi.`,
        }
      : {
          id: "npv",
          level: "fail",
          title: "NPV manfiy",
          detail: `${fmt(input.discountRate)}% diskont stavkasida loyiha talab qilingan daromadlilikni bermaydi. Narx, hajm yoki xarajatlarni qayta ko'rib chiqing.`,
        }
  );

  // 5. IRR diskont stavkasiga nisbatan
  if (fin.irr !== null) {
    results.push(
      fin.irr >= input.discountRate
        ? {
            id: "irr",
            level: "ok",
            title: "IRR yetarli",
            detail: `${fmt(fin.irr, 2)}% — diskont stavkasidan (${fmt(input.discountRate)}%) yuqori.`,
          }
        : {
            id: "irr",
            level: "fail",
            title: "IRR diskont stavkasidan past",
            detail: `${fmt(fin.irr, 2)}% < ${fmt(input.discountRate)}%. Loyiha joriy parametrlarda investitsiyani oqlamaydi.`,
          }
    );
  }

  // 6. Qoplanish muddati kredit muddatiga nisbatan
  if (fin.paybackPeriodYears !== null) {
    const loanYears = input.loanTermMonths / 12;
    results.push(
      fin.paybackPeriodYears <= loanYears
        ? {
            id: "payback",
            level: "ok",
            title: "Qoplanish muddati kredit muddatiga mos",
            detail: `${fmt(fin.paybackPeriodYears, 2)} yil — kredit muddati ${fmt(loanYears, 1)} yildan qisqa.`,
          }
        : {
            id: "payback",
            level: "warn",
            title: "Qoplanish muddati kredit muddatidan uzun",
            detail: `${fmt(fin.paybackPeriodYears, 2)} yil > ${fmt(loanYears, 1)} yil. Bank kredit muddatini uzaytirishni so'rashi mumkin.`,
          }
    );
  }

  // 7. Garov qoplamasi
  const collateralValue = (input.collateralItems ?? []).reduce(
    (sum, item) => sum + (item.value || 0),
    0
  );
  if (fin.loanAmount > 0) {
    if (collateralValue <= 0) {
      results.push({
        id: "collateral",
        level: "warn",
        title: "Garov ko'rsatilmagan",
        detail:
          "Banklar kredit uchun ta'minot talab qiladi. Garov bo'limini to'ldiring.",
      });
    } else {
      const coverage = pct(collateralValue, fin.loanAmount);
      results.push(
        coverage >= THRESHOLDS.minCollateralCoverage
          ? {
              id: "collateral",
              level: "ok",
              title: "Garov qoplamasi yetarli",
              detail: `Garov bahosi kredit summasining ${fmt(coverage)}% ini tashkil etadi.`,
            }
          : {
              id: "collateral",
              level: "warn",
              title: "Garov qoplamasi past",
              detail: `${fmt(coverage)}% — ko'p banklar kamida ${THRESHOLDS.minCollateralCoverage}% talab qiladi. Qo'shimcha ta'minot kerak bo'lishi mumkin.`,
            }
      );
    }
  }

  return results;
}

export function readinessSummary(results: RuleResult[]): {
  level: RuleLevel;
  failCount: number;
  warnCount: number;
} {
  const failCount = results.filter((r) => r.level === "fail").length;
  const warnCount = results.filter((r) => r.level === "warn").length;
  return {
    level: failCount > 0 ? "fail" : warnCount > 0 ? "warn" : "ok",
    failCount,
    warnCount,
  };
}
