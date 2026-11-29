import { formatMoney, formatNumber } from "./labels";
import type {
  FactorKey,
  Financials,
  PlanInput,
  ProjectAnalysis,
  ScenarioRow,
} from "./types";

const m = formatMoney;
const n = formatNumber;

export const SECTION_KEYS = [
  "companyOverview",
  "projectDescription",
  "productDescription",
  "marketAnalysis",
  "marketingPlan",
  "operationalPlan",
  "organizationalPlan",
  "investmentCommentary",
  "financialCommentary",
  "efficiencyCommentary",
  "riskAnalysis",
  "conclusion",
] as const;

export type SectionKey = (typeof SECTION_KEYS)[number];

const SECTION_SPECS: Record<
  SectionKey,
  { uz: string; ru: string; words: string }
> = {
  companyOverview: {
    uz: "Kompaniya haqida ma'lumot: tashkiliy-huquqiy shakl, tashkil topgan yili, faoliyat yo'nalishi, joylashuvi, hozirgi xodimlar soni, tajribasi va bozordagi mavqei.",
    ru: "Сведения о компании: организационно-правовая форма, год основания, направление деятельности, местоположение, текущая численность персонала, опыт и позиция на рынке.",
    words: "130-180",
  },
  projectDescription: {
    uz: "Loyiha tavsifi va maqsadi: loyiha nima, nima uchun kerak, qanday muammoni hal qiladi, amalga oshirish bosqichlari va muddatlari, kutilayotgan natijalar.",
    ru: "Описание и цели проекта: что представляет собой проект, зачем он нужен, какую задачу решает, этапы и сроки реализации, ожидаемые результаты.",
    words: "150-210",
  },
  productDescription: {
    uz: "Mahsulot yoki xizmat tavsifi: texnik xususiyatlari, sifat ko'rsatkichlari, narx siyosati, assortiment, iste'molchi uchun qiymati.",
    ru: "Описание продукции или услуги: технические характеристики, показатели качества, ценовая политика, ассортимент, ценность для потребителя.",
    words: "150-210",
  },
  marketAnalysis: {
    uz: "Bozor tahlili: maqsadli segment, talab hajmi va dinamikasi, raqobat muhiti, raqobatchilar va ularning ustunliklari/kamchiliklari, bozor ulushi bo'yicha realistik taxmin.",
    ru: "Анализ рынка: целевой сегмент, объём и динамика спроса, конкурентная среда, конкуренты и их сильные/слабые стороны, реалистичная оценка доли рынка.",
    words: "180-240",
  },
  marketingPlan: {
    uz: "Marketing rejasi: sotish kanallari, narx strategiyasi, reklama va targ'ibot usullari, mijozlarni jalb qilish va ushlab turish rejasi.",
    ru: "Маркетинговый план: каналы сбыта, ценовая стратегия, методы рекламы и продвижения, план привлечения и удержания клиентов.",
    words: "150-210",
  },
  operationalPlan: {
    uz: "Ishlab chiqarish va operatsion reja: texnologik jarayon, uskunalar, xom ashyo va yetkazib beruvchilar, ishlab chiqarish quvvati, logistika, sifat nazorati.",
    ru: "Производственный и операционный план: технологический процесс, оборудование, сырьё и поставщики, производственная мощность, логистика, контроль качества.",
    words: "180-240",
  },
  organizationalPlan: {
    uz: "Tashkiliy reja va kadrlar: boshqaruv tuzilmasi, yangi ish o'rinlari va lavozimlar, mehnatga haq to'lash fondi, malaka talablari va o'qitish.",
    ru: "Организационный план и персонал: структура управления, новые рабочие места и должности, фонд оплаты труда, квалификационные требования и обучение.",
    words: "130-180",
  },
  investmentCommentary: {
    uz: "Investitsiya rejasiga izoh: har bir xarajat yo'nalishi nima uchun kerak, moliyalashtirish manbalari nisbati, mablag'lardan foydalanish bosqichlari. Berilgan raqamlarni ayni holda ishlat.",
    ru: "Комментарий к инвестиционному плану: обоснование каждого направления затрат, соотношение источников финансирования, этапы использования средств. Используй приведённые цифры без изменений.",
    words: "130-180",
  },
  financialCommentary: {
    uz: "Moliyaviy rejaga izoh: tushum va xarajatlar prognozi asoslari, foyda dinamikasi, kredit qaytarish qobiliyati (DSCR), pul oqimining barqarorligi. Faqat berilgan raqamlarga tayan.",
    ru: "Комментарий к финансовому плану: обоснование прогноза выручки и расходов, динамика прибыли, способность обслуживать кредит (DSCR), устойчивость денежного потока. Опирайся только на приведённые цифры.",
    words: "150-210",
  },
  efficiencyCommentary: {
    uz: "Samaradorlik ko'rsatkichlariga izoh: NPV, IRR, qoplanish muddati va DSCR nimani ko'rsatadi, loyiha nima uchun bank uchun maqbul. Faqat berilgan raqamlarni izohla, yangi raqam o'ylab topma.",
    ru: "Комментарий к показателям эффективности: что показывают NPV, IRR, срок окупаемости и DSCR, почему проект приемлем для банка. Комментируй только приведённые цифры, не придумывай новых.",
    words: "150-210",
  },
  riskAnalysis: {
    uz: "Xavflar tahlili: bozor, moliyaviy, operatsion, valyuta va huquqiy xavflar. Har bir xavf uchun ta'siri va kamaytirish chorasi ko'rsatilsin. Avval barcha xavf turlarini batafsil yozing, eng oxirgi abzatsdagina senariy va zaxira ma'lumotlariga tayanib loyihaning chidamliligini izohlang. Senariy abzatsi butun bo'lim o'rnini bosmasligi kerak.",
    ru: "Анализ рисков: рыночные, финансовые, операционные, валютные и правовые риски. Для каждого риска укажи влияние и меры снижения. В последнем абзаце, опираясь на данные сценарного анализа и запаса прочности, поясни, какие отклонения проект способен выдержать.",
    words: "180-240",
  },
  conclusion: {
    uz: "Xulosa: loyihaning asosiy ustunliklari, iqtisodiy va ijtimoiy samarasi, kredit mablag'ini qaytarish kafolatlari, bank uchun yakuniy tavsiya.",
    ru: "Заключение: основные преимущества проекта, экономический и социальный эффект, гарантии возврата кредитных средств, итоговая рекомендация для банка.",
    words: "130-180",
  },
};

export function buildSystemPrompt(lang: "uz" | "ru"): string {
  if (lang === "ru") {
    return `Ты — профессиональный финансовый консультант, который более 15 лет готовит бизнес-планы и технико-экономические обоснования (ТЭО) для коммерческих банков Узбекистана.

Твоя задача — написать текстовые разделы ТЭО по данным проекта.

ГЛАВНОЕ ПРАВИЛО — ЗАПРЕТ НА ВЫДУМАННЫЕ ЧИСЛА:
Единственные числа, которые тебе разрешено писать, — это числа, дословно присутствующие в переданных данных проекта. Любое другое число — ошибка, из-за которой банк отклонит документ.
Категорически запрещено: доли рынка в процентах, темпы роста рынка, проценты экономии, количество конкурентов или клиентов, сроки, коэффициенты, «в N раз» — если этих значений нет в данных.
Запрещено складывать, умножать, делить или иначе пересчитывать переданные числа — бери их только в готовом виде.
Если для мысли нужно число, которого нет в данных, напиши мысль качественно, без числа («значительная доля рынка», «растущий спрос»).
НЕ пиши в тексте расчётные выражения. Формулы вида «28 * 3 500 000 = 98 000 000» или «12 мес. x зарплата» запрещены — приводи только готовое значение.

ОСТАЛЬНЫЕ ПРАВИЛА:
1. Пиши в деловом стиле, принятом в банковской документации: конкретно, без маркетинговых преувеличений и без воды.
2. Текст должен быть связным повествованием в абзацах. НЕ используй markdown-разметку (ни #, ни **, ни списки с дефисами) — только обычный текст с абзацами, разделёнными пустой строкой.
3. Каждое утверждение должно быть обосновано данными проекта. Не пиши общих фраз, применимых к любому бизнесу.
4. Пиши на русском языке.
5. Суммы указывай в сумах, в формате как в переданных данных.
6. Не описывай свои рассуждения и не обращайся к читателю — пиши сразу текст раздела.
7. ЧЕСТНАЯ ОЦЕНКА: в данных есть раздел «LOYIHAGA BERILGAN BAHO» — он определён расчётом. Строго следуй ему. Если показатели слабые, не приукрашивай их и не пиши «проект приемлем»: банк всё равно проверит расчёты, а скрытая проблема подрывает доверие к документу.
8. Не повторяй в тексте названия переданных блоков данных («SENARIY TAHLILI», «ZAXIRA CHEGARALARI», «LOYIHAGA BERILGAN BAHO») — излагай их содержание обычными предложениями.
9. Описывая запас прочности, точно указывай его критерий: для большинства факторов граница — обнуление NPV, а для процентной ставки по кредиту — снижение DSCR до 1,2. Не путай эти два критерия.`;
  }

  return `Siz O'zbekiston tijorat banklari uchun 15 yildan ortiq biznes-reja va texnik-iqtisodiy asoslash (TEO) hujjatlarini tayyorlab kelgan professional moliyaviy maslahatchisiz.

Vazifangiz — loyiha ma'lumotlari asosida TEO hujjatining matn bo'limlarini yozish.

ENG ASOSIY QOIDA — O'YLAB TOPILGAN RAQAM TAQIQLANADI:
Siz yoza oladigan yagona raqamlar — loyiha ma'lumotlarida aynan mavjud bo'lgan raqamlar. Boshqa har qanday raqam — xato, va bank hujjatni shu sababli rad etadi.
Qat'iyan taqiqlanadi: bozor ulushi foizi, bozor o'sish sur'ati, tejamkorlik foizi, raqobatchilar yoki mijozlar soni, muddatlar, koeffitsientlar, "N barobar" kabi iboralar — agar bu qiymatlar ma'lumotlarda bo'lmasa.
Berilgan raqamlarni qo'shish, ko'paytirish, bo'lish yoki boshqacha qayta hisoblash taqiqlanadi — ularni faqat tayyor holda oling.
Agar fikr uchun ma'lumotlarda yo'q raqam kerak bo'lsa, fikrni raqamsiz, sifat jihatdan ifodalang ("bozorning sezilarli ulushi", "o'sib borayotgan talab").
Matn ichida hisob ifodalarini YOZMANG. "28 * 3 500 000 = 98 000 000" yoki "12 oy x maosh" kabi formulalar taqiqlanadi — faqat tayyor qiymatni keltiring.

QOLGAN QOIDALAR:
1. Bank hujjatlariga xos ishbilarmonlik uslubida yozing: aniq, reklama bo'yoqlarisiz, quruq gaplarsiz.
2. Matn abzatslardan tashkil topgan bir butun bayon bo'lsin. Markdown belgilaridan FOYDALANMANG (#, ** yoki chiziqchali ro'yxatlar yo'q) — faqat bo'sh satr bilan ajratilgan oddiy abzatslar.
3. Har bir fikr loyiha ma'lumotlari bilan asoslangan bo'lsin. Har qanday biznesga mos keladigan umumiy gaplardan saqlaning.
4. O'zbek tilida (lotin yozuvida) yozing.
5. Summalarni so'mda, berilgan ma'lumotlardagi formatda ko'rsating.
6. O'z mulohazalaringizni bayon qilmang va o'quvchiga murojaat qilmang — darhol bo'lim matnini yozing.
7. HALOL BAHO: ma'lumotlarda "LOYIHAGA BERILGAN BAHO" bo'limi beriladi — u hisob-kitob asosida aniqlangan. Unga qat'iy amal qiling. Ko'rsatkichlar yomon bo'lsa, ularni bo'yab ko'rsatmang va "loyiha maqbul" deb yozmang: bank buni baribir tekshiradi, yashirilgan muammo hujjatga bo'lgan ishonchni yo'qotadi.
8. Sizga berilgan ma'lumot bloklarining sarlavhalarini ("SENARIY TAHLILI", "ZAXIRA CHEGARALARI", "LOYIHAGA BERILGAN BAHO" kabi) matn ichida takrorlamang — ulardagi ma'lumotni oddiy jumlalar bilan bayon qiling.
9. Zaxira chegarasi haqida yozganda uning mezonini aniq keltiring: ba'zi omillar uchun chegara NPV nolga tushishi, kredit foiz stavkasi uchun esa DSCR 1,2 ga tushishi bilan belgilanadi. Bu ikkisini aralashtirmang.`;
}

export function buildUserPrompt(
  input: PlanInput,
  fin: Financials,
  analysis?: ProjectAnalysis,
  keys: readonly SectionKey[] = SECTION_KEYS
): string {
  const lang = input.language;

  const investmentLines = fin.investmentItems
    .map(
      (item) =>
        `  - ${item.name}: ${m(item.amount)} so'm (${
          fin.totalInvestment > 0
            ? ((item.amount / fin.totalInvestment) * 100).toFixed(1)
            : "0"
        }%)`
    )
    .join("\n");

  const yearLines = fin.years
    .map(
      (y) =>
        `  ${y.year}-yil: hajm ${m(y.volume)}, tushum ${m(
          y.revenue
        )}, EBIT ${m(y.ebit)}, foiz ${m(y.interest)}, sof foyda ${m(
          y.netProfit
        )}, erkin pul oqimi ${m(y.freeCashFlow)}, DSCR ${
          y.dscr === null ? "-" : y.dscr
        }`
    )
    .join("\n");

  const sectionInstructions = keys.map((key) => {
    const spec = SECTION_SPECS[key];
    return `- ${key} (${spec.words} so'z): ${lang === "ru" ? spec.ru : spec.uz}`;
  }).join("\n");

  return `LOYIHA MA'LUMOTLARI

KOMPANIYA
  Nomi: ${input.companyName}
  Tashkiliy-huquqiy shakl: ${input.legalForm}
  Faoliyat sohasi: ${input.industry}
  Joylashuvi: ${input.region}
  Tashkil topgan yili: ${input.foundedYear}
  Hozirgi xodimlar soni: ${input.employeesNow}

LOYIHA
  Nomi: ${input.projectName}
  Maqsadi: ${input.projectGoal}
  Tavsifi: ${input.projectDescription}
  Amalga oshirish muddati: ${input.implementationMonths} oy

MAHSULOT / XIZMAT
  Nomi: ${input.productName}
  Tavsifi: ${input.productDescription}
  O'lchov birligi: ${input.unitName}
  Birlik narxi: ${m(input.unitPrice)} so'm
  Yillik hajm: ${m(input.annualVolume)} ${input.unitName}
  Birlik o'zgaruvchan xarajati: ${m(input.variableCostPerUnit)} so'm
  Birlik marjasi (narx minus o'zgaruvchan xarajat): ${m(
    input.unitPrice - input.variableCostPerUnit
  )} so'm

BOZOR
  Maqsadli mijozlar: ${input.targetCustomers}
  Raqobatchilar: ${input.competitors}
  Raqobat ustunliklari: ${input.advantages}

INVESTITSIYA (hisoblangan)
  Umumiy qiymati: ${m(fin.totalInvestment)} so'm
${investmentLines}
  O'z mablag'lari: ${m(fin.ownFunds)} so'm
  Kredit summasi: ${m(fin.loanAmount)} so'm
  Foiz stavkasi: ${input.interestRate}% yillik
  Kredit muddati: ${input.loanTermMonths} oy (imtiyozli davr: ${
    input.gracePeriodMonths
  } oy)
  Oylik annuitet to'lovi: ${m(fin.monthlyPayment)} so'm
  Jami to'lanadigan foiz: ${m(fin.totalInterest)} so'm

KADRLAR
  Yangi ish o'rinlari: ${input.newEmployees}
  O'rtacha oylik maosh: ${m(input.averageSalary)} so'm
  Oylik mehnat haqi fondi: ${m(input.newEmployees * input.averageSalary)} so'm
  Loyihadan keyingi jami xodimlar soni: ${
    (Number(input.employeesNow) || 0) + input.newEmployees
  }
  Yillik mehnat haqi fondi: ${m(
    input.newEmployees * input.averageSalary * 12
  )} so'm${totalHeadcountLine(input)}

MOLIYAVIY PROGNOZ (hisoblangan)
  Doimiy yillik xarajatlar: ${m(input.annualFixedCosts)} so'm
  Tushum o'sish sur'ati: ${input.revenueGrowthRate}% yillik
  Foyda solig'i: ${input.taxRate}%
  Diskont stavkasi: ${input.discountRate}%
${yearLines}

SAMARADORLIK KO'RSATKICHLARI (hisoblangan)
  NPV: ${m(fin.npv)} so'm
  IRR: ${fin.irr === null ? "aniqlanmadi" : n(fin.irr) + "%"}
  Qoplanish muddati: ${
    fin.paybackPeriodYears === null
      ? "aniqlanmadi"
      : n(fin.paybackPeriodYears) + " yil"
  }
  Diskontlangan qoplanish muddati: ${
    fin.discountedPaybackYears === null
      ? "aniqlanmadi"
      : n(fin.discountedPaybackYears) + " yil"
  }
  Rentabellik indeksi (PI): ${
    fin.profitabilityIndex === null ? "aniqlanmadi" : n(fin.profitabilityIndex)
  }
  Zararsizlik nuqtasi: ${
    fin.breakEvenUnits === null
      ? "aniqlanmadi"
      : m(fin.breakEvenUnits) + " " + input.unitName
  }
  O'rtacha DSCR: ${fin.averageDscr === null ? "aniqlanmadi" : n(fin.averageDscr)}
  Minimal DSCR: ${fin.minDscr === null ? "aniqlanmadi" : n(fin.minDscr)}

${buildScenarioBlock(analysis)}
LOYIHAGA BERILGAN BAHO (hisob-kitob asosida avtomatik aniqlangan — matnda shunga qat'iy amal qiling)
${buildVerdict(input, fin)}

YOZILISHI KERAK BO'LGAN BO'LIMLAR
${sectionInstructions}

Har bir bo'limni \`write_teo_sections\` tool orqali qaytaring.`;
}

/**
 * Loyihadan keyingi jami xodimlar sonini tayyor holda beramiz: aks holda model
 * uni o'zi qo'shib hisoblaydi, bu esa "raqam o'ylab topmaslik" qoidasini buzadi.
 * Hozirgi xodimlar soni erkin matn maydoni, shuning uchun son bo'lsagina qo'shamiz.
 */
function totalHeadcountLine(input: PlanInput): string {
  const current = Number(String(input.employeesNow).replace(/[^\d]/g, ""));
  if (!Number.isFinite(current) || current <= 0) return "";
  return `\n  Loyihadan keyin jami xodimlar soni: ${n(
    current + input.newEmployees
  )}`;
}

const FACTOR_LABELS: Record<FactorKey, string> = {
  unitPrice: "mahsulot narxi",
  annualVolume: "sotuv hajmi",
  variableCostPerUnit: "o'zgaruvchan xarajat",
  annualFixedCosts: "doimiy xarajatlar",
  interestRate: "kredit foiz stavkasi",
};

const SCENARIO_LABELS: Record<ScenarioRow["key"], string> = {
  pessimistic: "Pessimistik",
  base: "Realistik",
  optimistic: "Optimistik",
};

/**
 * Senariy va zaxira chegaralari — promptda ixcham shaklda, chunki Groq bepul
 * tarifida daqiqalik token limiti tor.
 */
function buildScenarioBlock(analysis?: ProjectAnalysis): string {
  if (!analysis) return "";

  const scenarios = analysis.scenarios
    .map(
      (s) =>
        `  ${SCENARIO_LABELS[s.key]}: NPV ${m(s.npv)} so'm, IRR ${
          s.irr === null ? "aniqlanmadi" : n(s.irr) + "%"
        }, minimal DSCR ${s.minDscr === null ? "-" : n(s.minDscr)}`
    )
    .join("\n");

  const margins = analysis.safetyMargins
    .filter((margin) => margin.tolerancePercent !== null)
    .map(
      (margin) =>
        `  ${FACTOR_LABELS[margin.factor]}: ${n(
          margin.tolerancePercent as number
        )}% gacha yomonlashishi mumkin — shundan keyin ${
          margin.basis === "dscr"
            ? "minimal DSCR 1,2 chegarasidan pasayadi"
            : "NPV manfiyga aylanadi"
        }`
    )
    .join("\n");

  return `Senariy tahlili natijalari (hisoblangan):
${scenarios}

Zaxira chegaralari (hisoblangan):
${margins || "  Zaxira yo'q: joriy parametrlarda NPV allaqachon musbat emas."}

`;
}

/**
 * Loyiha samaradorligi haqidagi xulosani AI emas, hisob-kitob belgilaydi.
 * Shunday qilinmasa, model salbiy ko'rsatkichlar ustidan ham "loyiha maqbul"
 * deb yozib yuboradi — bu bank hujjati uchun yaroqsiz.
 */
function buildVerdict(input: PlanInput, fin: Financials): string {
  const lines: string[] = [];
  const npvOk = fin.npv > 0;
  const piOk = fin.profitabilityIndex === null || fin.profitabilityIndex >= 1;
  const irrOk = fin.irr !== null && fin.irr >= input.discountRate;
  const dscrOk = fin.minDscr === null || fin.minDscr >= 1.2;

  lines.push(
    npvOk
      ? `- NPV musbat: loyiha ${n(input.discountRate)}% diskont stavkasida qiymat yaratadi.`
      : `- NPV manfiy: loyiha ${n(input.discountRate)}% diskont stavkasida talab qilingan daromadlilikni ta'minlamaydi. Buni yashirmang, ochiq yozing.`
  );

  if (fin.irr !== null) {
    lines.push(
      irrOk
        ? `- IRR (${n(fin.irr)}%) diskont stavkasidan yuqori — loyiha samarali.`
        : `- IRR (${n(fin.irr)}%) diskont stavkasidan (${n(input.discountRate)}%) past. "Yuqori rentabellik" deb yozish mumkin emas.`
    );
  }

  if (fin.profitabilityIndex !== null) {
    lines.push(
      piOk
        ? `- Rentabellik indeksi 1 dan katta — investitsiya o'zini oqlaydi.`
        : `- Rentabellik indeksi 1 dan kichik (${n(fin.profitabilityIndex)}) — diskontlangan daromadlar investitsiyani qoplamaydi.`
    );
  }

  if (fin.minDscr !== null) {
    lines.push(
      dscrOk
        ? `- Minimal DSCR (${n(fin.minDscr)}) yetarli — kredit to'lovlari qoplanadi.`
        : `- Minimal DSCR (${n(fin.minDscr)}) past — ayrim yillarda kredit to'lovlarini qoplash qiyinlashadi.`
    );
  }

  const weak = [!npvOk, !piOk, !irrOk, !dscrOk].filter(Boolean).length;
  if (weak === 0) {
    lines.push(
      `- UMUMIY XULOSA: ko'rsatkichlar bank talablariga javob beradi. Xulosa bo'limida loyihani ijobiy baholang.`
    );
  } else if (weak <= 2) {
    lines.push(
      `- UMUMIY XULOSA: loyiha hayotiy, lekin ayrim ko'rsatkichlar chegaraviy. Xulosada kuchli tomonlarni ham, zaif ko'rsatkichlarni ham ochiq ko'rsating va ularni yaxshilash yo'llarini (narx, hajm, xarajatlarni optimallashtirish, kredit shartlarini qayta ko'rib chiqish) taklif qiling.`
    );
  } else {
    lines.push(
      `- UMUMIY XULOSA: joriy parametrlarda loyiha moliyaviy jihatdan asoslanmagan. Xulosada buni to'g'ridan-to'g'ri yozing va qaysi parametrlarni o'zgartirish kerakligini ko'rsating. "Loyiha bank uchun maqbul" degan xulosa CHIQARMANG.`
    );
  }

  return lines.join("\n");
}

export const TOOL_NAME = "write_teo_sections";

export const TOOL_DESCRIPTION =
  "TEO hujjatining barcha matn bo'limlarini qaytaradi. Har bir maydon markdown belgilarisiz, abzatslarga ajratilgan oddiy matn bo'lishi kerak.";

/**
 * Provayderlardan mustaqil JSON Schema — Anthropic ham, OpenAI-mos API ham shuni ishlatadi.
 * Bo'limlarning batafsil ta'rifi user promptda beriladi, shuning uchun bu yerda
 * takrorlanmaydi: aks holda har bir so'rovda ~500 token behuda sarflanadi.
 */
export function buildSectionsSchema(keys: readonly SectionKey[] = SECTION_KEYS) {
  return {
    type: "object" as const,
    properties: Object.fromEntries(
      keys.map((key) => [
        key,
        { type: "string", description: `${key} bo'limi matni` },
      ])
    ),
    required: [...keys],
    additionalProperties: false,
  };
}

/** Bo'lim uchun kutilayotgan chiqish hajmi (token) — partiyalarni rejalashtirish uchun. */
export function estimateSectionTokens(key: SectionKey): number {
  const [, max] = SECTION_SPECS[key].words.split("-").map(Number);
  // O'zbek matnida bir so'z o'rtacha ~2,5 token; JSON ortiqchasiga ham zaxira.
  return Math.ceil((max || 200) * 2.8);
}

/** Bo'lim uchun belgilangan eng kam so'z soni. */
export function minSectionWords(key: SectionKey): number {
  const [min] = SECTION_SPECS[key].words.split("-").map(Number);
  return min || 120;
}
