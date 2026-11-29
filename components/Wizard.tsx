"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { NumberField, SelectField, TextArea, TextField } from "./Fields";
import { ReadinessPanel } from "./ReadinessPanel";
import { checkBankReadiness } from "@/lib/bank-rules";
import { calculateFinancials } from "@/lib/finance";
import { formatMoney, formatNumber } from "@/lib/labels";
import type { PlanInput } from "@/lib/types";

const STEPS = [
  "Kompaniya",
  "Loyiha",
  "Mahsulot",
  "Bozor",
  "Investitsiya",
  "Moliya",
];

const DEFAULT_INPUT: PlanInput = {
  language: "uz",
  companyName: "",
  legalForm: "MChJ",
  industry: "",
  region: "",
  foundedYear: "",
  employeesNow: "",
  projectName: "",
  projectGoal: "",
  projectDescription: "",
  implementationMonths: 12,
  productName: "",
  productDescription: "",
  unitName: "dona",
  unitPrice: 0,
  annualVolume: 0,
  targetCustomers: "",
  competitors: "",
  advantages: "",
  investmentItems: [
    { name: "Uskuna va texnika", amount: 0 },
    { name: "Bino va qurilish ishlari", amount: 0 },
    { name: "Aylanma mablag'", amount: 0 },
  ],
  ownFunds: 0,
  loanAmount: 0,
  interestRate: 22,
  loanTermMonths: 36,
  gracePeriodMonths: 6,
  collateralItems: [{ type: "Ko'chmas mulk", description: "", value: 0 }],
  variableCostPerUnit: 0,
  annualFixedCosts: 0,
  newEmployees: 0,
  averageSalary: 0,
  revenueGrowthRate: 10,
  taxRate: 15,
  discountRate: 20,
  projectionYears: 5,
};

export default function Wizard() {
  const [step, setStep] = useState(0);
  const [input, setInput] = useState<PlanInput>(DEFAULT_INPUT);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  function set<K extends keyof PlanInput>(key: K, value: PlanInput[K]) {
    setInput((prev) => ({ ...prev, [key]: value }));
  }

  const totalInvestment = input.investmentItems.reduce(
    (sum, item) => sum + (item.amount || 0),
    0
  );
  const fundingTotal = input.ownFunds + input.loanAmount;
  const collateralTotal = input.collateralItems.reduce(
    (sum, item) => sum + (item.value || 0),
    0
  );

  const preview = useMemo(() => {
    if (input.unitPrice <= 0 || input.annualVolume <= 0 || totalInvestment <= 0) {
      return null;
    }
    try {
      return calculateFinancials(input);
    } catch {
      return null;
    }
  }, [input, totalInvestment]);

  const readiness = useMemo(
    () => (preview ? checkBankReadiness(input, preview) : null),
    [input, preview]
  );

  const stepErrors = useMemo<string[]>(() => {
    const errors: string[] = [];
    if (step === 0) {
      if (!input.companyName.trim()) errors.push("Tashkilot nomini kiriting");
      if (!input.industry.trim()) errors.push("Faoliyat sohasini kiriting");
    }
    if (step === 1) {
      if (!input.projectName.trim()) errors.push("Loyiha nomini kiriting");
      if (!input.projectGoal.trim()) errors.push("Loyiha maqsadini kiriting");
    }
    if (step === 2) {
      if (!input.productName.trim()) errors.push("Mahsulot nomini kiriting");
      if (input.unitPrice <= 0) errors.push("Birlik narxini kiriting");
      if (input.annualVolume <= 0) errors.push("Yillik hajmni kiriting");
    }
    if (step === 3) {
      if (!input.targetCustomers.trim())
        errors.push("Maqsadli mijozlarni yozing");
    }
    if (step === 4) {
      if (totalInvestment <= 0)
        errors.push("Kamida bitta investitsiya moddasini kiriting");
      if (input.gracePeriodMonths >= input.loanTermMonths)
        errors.push("Imtiyozli davr kredit muddatidan qisqa bo'lishi kerak");
    }
    return errors;
  }, [step, input, totalInvestment]);

  async function submit() {
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error ?? "Noma'lum xatolik yuz berdi");
        setSubmitting(false);
        return;
      }
      router.push(`/plan/${data.id}`);
    } catch {
      setError("Serverga ulanib bo'lmadi. Internetni tekshirib qayta urinib ko'ring.");
      setSubmitting(false);
    }
  }

  if (submitting) {
    return (
      <div className="py-24 text-center">
        <div className="mx-auto h-10 w-10 animate-spin rounded-full border-[3px] border-line border-t-brand" />
        <h2 className="mt-6 text-lg font-semibold">
          Hujjat tayyorlanmoqda...
        </h2>
        <p className="mt-2 text-sm text-muted">
          Moliyaviy ko&apos;rsatkichlar hisoblandi, AI hujjat matnini yozmoqda.
          Bu 1–3 daqiqa vaqt olishi mumkin. Sahifani yopmang.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_280px]">
      <div>
        <ol className="flex flex-wrap gap-1.5 mb-8">
          {STEPS.map((name, i) => (
            <li key={name}>
              <button
                onClick={() => i < step && setStep(i)}
                disabled={i > step}
                className={`text-xs font-semibold px-2.5 py-1.5 rounded-md transition-colors ${
                  i === step
                    ? "bg-brand text-white"
                    : i < step
                      ? "bg-brand-soft text-brand hover:opacity-80"
                      : "bg-surface text-muted cursor-default"
                }`}
              >
                {i + 1}. {name}
              </button>
            </li>
          ))}
        </ol>

        {step === 0 && (
          <Section
            title="Kompaniya ma'lumotlari"
            note="Korxonangiz haqida qisqacha. Bular hujjatning birinchi sahifasiga chiqadi."
          >
            <TextField
              label="Tashkilot nomi"
              value={input.companyName}
              onChange={(v) => set("companyName", v)}
              example={'"Agro Invest" MChJ'}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                label="Korxona shakli"
                value={input.legalForm}
                onChange={(v) => set("legalForm", v)}
                options={[
                  { value: "MChJ", label: "MChJ" },
                  { value: "Yakka tartibdagi tadbirkor", label: "Yakka tartibdagi tadbirkor" },
                  { value: "Oilaviy korxona", label: "Oilaviy korxona" },
                  { value: "Fermer xo'jaligi", label: "Fermer xo'jaligi" },
                  { value: "AJ", label: "Aksiyadorlik jamiyati" },
                  { value: "Dehqon xo'jaligi", label: "Dehqon xo'jaligi" },
                ]}
              />
              <TextField
                label="Nima bilan shug'ullanasiz"
                value={input.industry}
                onChange={(v) => set("industry", v)}
                example="Oziq-ovqat ishlab chiqarish"
              />
              <TextField
                label="Qayerda joylashgan"
                value={input.region}
                onChange={(v) => set("region", v)}
                example="Surxondaryo viloyati, Termiz shahri"
              />
              <TextField
                label="Tashkil topgan yili"
                value={input.foundedYear}
                onChange={(v) => set("foundedYear", v)}
                example="2019"
              />
              <TextField
                label="Hozirgi xodimlar soni"
                value={input.employeesNow}
                onChange={(v) => set("employeesNow", v)}
                example="8 kishi"
              />
              <SelectField
                label="Hujjat tili"
                value={input.language}
                onChange={(v) => set("language", v === "ru" ? "ru" : "uz")}
                options={[
                  { value: "uz", label: "O'zbek tili" },
                  { value: "ru", label: "Rus tili" },
                ]}
                hint="Hujjat shu tilda yoziladi"
              />
            </div>
          </Section>
        )}

        {step === 1 && (
          <Section
            title="Loyiha haqida"
            note="Nima qilmoqchisiz? Qanchalik batafsil yozsangiz, hujjat shunchalik yaxshi chiqadi."
          >
            <TextField
              label="Loyiha nomi"
              value={input.projectName}
              onChange={(v) => set("projectName", v)}
              example="Yangi non ishlab chiqarish liniyasini tashkil etish"
            />
            <TextArea
              label="Nima uchun bu loyiha kerak"
              value={input.projectGoal}
              onChange={(v) => set("projectGoal", v)}
              rows={3}
              example="Shahrimizda sifatli nonga talab katta. Biz shu talabni qondirmoqchimiz va ishlab chiqarishni ko'paytirmoqchimiz."
            />
            <TextArea
              label="Nima qilmoqchisiz"
              value={input.projectDescription}
              onChange={(v) => set("projectDescription", v)}
              rows={6}
              example="Turkiyadan avtomatik non liniyasi olamiz, binoni ta'mirlaymiz, 2 ta yuk mashinasi sotib olamiz. Ishni 10 oyda tugatamiz."
              hint="Eng muhim maydon. Qanchalik ko'p yozsangiz, hujjat shunchalik aniq bo'ladi."
            />
            <NumberField
              label="Loyiha necha oyda tugaydi"
              value={input.implementationMonths}
              onChange={(v) => set("implementationMonths", v)}
              example="10"
              suffix="oy"
            />
          </Section>
        )}

        {step === 2 && (
          <Section
            title="Mahsulot yoki xizmat"
            note="Nima sotasiz, qanchadan va yiliga qancha? Barcha hisob-kitob shu raqamlardan boshlanadi."
          >
            <TextField
              label="Mahsulot / xizmat nomi"
              value={input.productName}
              onChange={(v) => set("productName", v)}
              example="Bug'doy noni, 600 gramm"
            />
            <TextArea
              label="Mahsulot qanday"
              value={input.productDescription}
              onChange={(v) => set("productDescription", v)}
              rows={5}
              example="Oliy navli undan pishiriladi, paketda sotiladi, 3 kun buzilmaydi."
            />
            <div className="grid gap-4 sm:grid-cols-3">
              <TextField
                label="O'lchov birligi"
                value={input.unitName}
                onChange={(v) => set("unitName", v)}
                example="dona, kg, tonna, litr"
              />
              <NumberField
                label="Bitta mahsulot narxi"
                value={input.unitPrice}
                onChange={(v) => set("unitPrice", v)}
                example="3500"
                money
              />
              <NumberField
                label="Bir yilda qancha sotasiz"
                value={input.annualVolume}
                onChange={(v) => set("annualVolume", v)}
                example="1 800 000"
                suffix={input.unitName.slice(0, 5)}
              />
            </div>
            {input.unitPrice > 0 && input.annualVolume > 0 ? (
              <p className="text-sm rounded-lg bg-brand-soft px-3 py-2">
                1-yil tushumi:{" "}
                <strong className="tabular-nums">
                  {formatMoney(input.unitPrice * input.annualVolume)}
                </strong>{" "}
                so&apos;m
              </p>
            ) : null}
          </Section>
        )}

        {step === 3 && (
          <Section
            title="Bozor va raqobat"
            note="Kimga sotasiz va nima uchun sizdan olishadi?"
          >
            <TextArea
              label="Kim sotib oladi"
              value={input.targetCustomers}
              onChange={(v) => set("targetCustomers", v)}
              rows={4}
              example="Shahardagi do'konlar, kafelar va oddiy xaridorlar."
            />
            <TextArea
              label="Raqobatchilaringiz kim"
              value={input.competitors}
              onChange={(v) => set("competitors", v)}
              rows={4}
              example="Shahrimizda 4 ta nonvoyxona bor. Ular qo'lda pishiradi, nonni paketlamaydi."
            />
            <TextArea
              label="Nega sizdan olishadi"
              value={input.advantages}
              onChange={(v) => set("advantages", v)}
              rows={4}
              example="Nonimiz paketlangan, uzoq turadi va har kuni o'z mashinamizda yetkazamiz."
            />
          </Section>
        )}

        {step === 4 && (
          <Section
            title="Investitsiya va moliyalashtirish"
            note="Pul nimalarga sarflanadi va qayerdan olinadi?"
          >
            <div>
              <span className="field-label">Investitsiya tarkibi</span>
              <div className="space-y-2">
                {input.investmentItems.map((item, idx) => (
                  <div key={idx} className="flex gap-2">
                    <input
                      className="field-input flex-1"
                      value={item.name}
                      placeholder="Xarajat nomi"
                      onChange={(e) => {
                        const items = [...input.investmentItems];
                        items[idx] = { ...items[idx], name: e.target.value };
                        set("investmentItems", items);
                      }}
                    />
                    <input
                      className="field-input w-44 tabular-nums"
                      type="number"
                      value={item.amount}
                      onChange={(e) => {
                        const items = [...input.investmentItems];
                        items[idx] = {
                          ...items[idx],
                          amount: Math.max(Number(e.target.value) || 0, 0),
                        };
                        set("investmentItems", items);
                      }}
                    />
                    <button
                      type="button"
                      aria-label="O'chirish"
                      className="px-2.5 text-muted hover:text-ink"
                      onClick={() =>
                        set(
                          "investmentItems",
                          input.investmentItems.filter((_, i) => i !== idx)
                        )
                      }
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
              <div className="mt-2 flex items-center justify-between">
                <button
                  type="button"
                  className="text-sm font-semibold text-brand hover:underline"
                  onClick={() =>
                    set("investmentItems", [
                      ...input.investmentItems,
                      { name: "", amount: 0 },
                    ])
                  }
                >
                  + Modda qo&apos;shish
                </button>
                <span className="text-sm">
                  Jami:{" "}
                  <strong className="tabular-nums">
                    {formatMoney(totalInvestment)}
                  </strong>{" "}
                  so&apos;m
                </span>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <NumberField
                label="O'z pulingiz"
                value={input.ownFunds}
                onChange={(v) => set("ownFunds", v)}
                example="900 000 000"
                money
              />
              <NumberField
                label="Bankdan so'ralayotgan kredit"
                value={input.loanAmount}
                onChange={(v) => set("loanAmount", v)}
                example="2 400 000 000"
                money
              />
              <NumberField
                label="Kredit foizi"
                value={input.interestRate}
                onChange={(v) => set("interestRate", v)}
                example="22"
                suffix="% / yil"
              />
              <NumberField
                label="Kredit muddati"
                value={input.loanTermMonths}
                onChange={(v) => set("loanTermMonths", v)}
                example="60 oy = 5 yil"
                suffix="oy"
              />
              <NumberField
                label="Imtiyozli davr"
                value={input.gracePeriodMonths}
                onChange={(v) => set("gracePeriodMonths", v)}
                example="9"
                suffix="oy"
                hint="Boshlanishida faqat foiz to'lanadigan davr. Asosiy qarz keyin boshlanadi"
              />
            </div>

            {fundingTotal !== totalInvestment && totalInvestment > 0 ? (
              <p className="text-sm rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-amber-900">
                Moliyalashtirish manbalari ({formatMoney(fundingTotal)})
                investitsiya summasiga ({formatMoney(totalInvestment)}) teng
                emas. Farq: {formatMoney(Math.abs(fundingTotal - totalInvestment))} so&apos;m.
              </p>
            ) : null}

            <div className="border-t border-line pt-5">
              <span className="field-label">Garov (kredit ta&apos;minoti)</span>
              <p className="field-hint mb-2">
                Banklar odatda kredit summasining 125% idan yuqori baholangan
                ta&apos;minot talab qiladi.
              </p>
              <div className="space-y-2">
                {input.collateralItems.map((item, idx) => (
                  <div key={idx} className="flex gap-2">
                    <select
                      className="field-select w-40"
                      value={item.type}
                      onChange={(e) => {
                        const items = [...input.collateralItems];
                        items[idx] = { ...items[idx], type: e.target.value };
                        set("collateralItems", items);
                      }}
                    >
                      {[
                        "Ko'chmas mulk",
                        "Uskuna",
                        "Transport",
                        "Tovar zaxirasi",
                        "Kafillik",
                        "Depozit",
                        "Boshqa",
                      ].map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                    <input
                      className="field-input flex-1"
                      value={item.description}
                      placeholder="Tavsifi (manzili, qiymati asoslanishi)"
                      onChange={(e) => {
                        const items = [...input.collateralItems];
                        items[idx] = {
                          ...items[idx],
                          description: e.target.value,
                        };
                        set("collateralItems", items);
                      }}
                    />
                    <input
                      className="field-input w-44 tabular-nums"
                      type="number"
                      value={item.value}
                      onChange={(e) => {
                        const items = [...input.collateralItems];
                        items[idx] = {
                          ...items[idx],
                          value: Math.max(Number(e.target.value) || 0, 0),
                        };
                        set("collateralItems", items);
                      }}
                    />
                    <button
                      type="button"
                      aria-label="O'chirish"
                      className="px-2.5 text-muted hover:text-ink"
                      onClick={() =>
                        set(
                          "collateralItems",
                          input.collateralItems.filter((_, i) => i !== idx)
                        )
                      }
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
              <div className="mt-2 flex items-center justify-between">
                <button
                  type="button"
                  className="text-sm font-semibold text-brand hover:underline"
                  onClick={() =>
                    set("collateralItems", [
                      ...input.collateralItems,
                      { type: "Ko'chmas mulk", description: "", value: 0 },
                    ])
                  }
                >
                  + Garov qo&apos;shish
                </button>
                <span className="text-sm">
                  Jami:{" "}
                  <strong className="tabular-nums">
                    {formatMoney(collateralTotal)}
                  </strong>{" "}
                  so&apos;m
                  {input.loanAmount > 0 && collateralTotal > 0 ? (
                    <span className="text-muted">
                      {" "}
                      ({formatNumber((collateralTotal / input.loanAmount) * 100)}
                      % qoplama)
                    </span>
                  ) : null}
                </span>
              </div>
            </div>
          </Section>
        )}

        {step === 5 && (
          <Section
            title="Xarajatlar"
            note="Doimiy va o'zgaruvchan xarajatlar. Bulardan foyda va kredit qaytarish qobiliyati hisoblanadi."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <NumberField
                label={`O'zgaruvchan xarajat (1 ${input.unitName})`}
                value={input.variableCostPerUnit}
                onChange={(v) => set("variableCostPerUnit", v)}
                example="1950"
                money
                hint="Bitta mahsulotga ketadigan xarajat: xom ashyo, material, qadoq"
              />
              <NumberField
                label="Yiliga doimiy xarajatlar"
                value={input.annualFixedCosts}
                onChange={(v) => set("annualFixedCosts", v)}
                example="740 000 000"
                money
                hint="Har oy baribir to'lanadigan xarajatlar: ijara, svet, gaz, transport. Maosh bu yerga kirmaydi"
              />
              <NumberField
                label="Nechta yangi xodim olasiz"
                value={input.newEmployees}
                onChange={(v) => set("newEmployees", v)}
                example="28"
                suffix="kishi"
              />
              <NumberField
                label="Bitta xodimning oylik maoshi"
                value={input.averageSalary}
                onChange={(v) => set("averageSalary", v)}
                example="3 500 000"
                money
              />
              <NumberField
                label="Savdo har yili necha foiz oshadi"
                value={input.revenueGrowthRate}
                onChange={(v) => set("revenueGrowthRate", v)}
                example="8"
                suffix="% / yil"
                hint="Har yili savdo qancha o'sishini kutyapsiz. Bilmasangiz 5-10 qoldiring"
              />
              <NumberField
                label="Foyda solig'i stavkasi"
                value={input.taxRate}
                onChange={(v) => set("taxRate", v)}
                example="15"
                suffix="%"
                hint="Korxona foydasidan to'lanadigan soliq"
              />
              <NumberField
                label="Diskont stavkasi"
                value={input.discountRate}
                onChange={(v) => set("discountRate", v)}
                example="24"
                suffix="%"
                hint="Pulning vaqt qiymati. Odatda kredit foizidan biroz yuqori olinadi"
              />
              <NumberField
                label="Hisob necha yilga tuzilsin"
                value={input.projectionYears}
                onChange={(v) => set("projectionYears", v)}
                example="5"
                suffix="yil"
                hint="Banklar odatda 5 yilni so'raydi"
              />
            </div>
          </Section>
        )}

        {error ? (
          <p className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </p>
        ) : null}

        {stepErrors.length > 0 ? (
          <ul className="mt-6 space-y-1 text-sm text-amber-900">
            {stepErrors.map((message) => (
              <li key={message}>• {message}</li>
            ))}
          </ul>
        ) : null}

        <div className="mt-8 flex items-center justify-between gap-3 border-t border-line pt-5">
          <button
            type="button"
            className="btn-ghost"
            onClick={() => setStep((s) => Math.max(s - 1, 0))}
            disabled={step === 0}
          >
            Orqaga
          </button>
          {step < STEPS.length - 1 ? (
            <button
              type="button"
              className="btn-primary"
              disabled={stepErrors.length > 0}
              onClick={() => setStep((s) => s + 1)}
            >
              Keyingisi
            </button>
          ) : (
            <button
              type="button"
              className="btn-primary"
              disabled={stepErrors.length > 0 || totalInvestment <= 0}
              onClick={submit}
            >
              Hujjatni tayyorlash
            </button>
          )}
        </div>
      </div>

      <aside className="lg:sticky lg:top-6 lg:self-start">
        <div className="rounded-xl border border-line p-4">
          <h3 className="text-sm font-semibold">Jonli hisob-kitob</h3>
          {preview ? (
            <dl className="mt-3 space-y-2 text-sm">
              <Metric
                label="Investitsiya"
                value={`${formatMoney(preview.totalInvestment)}`}
              />
              <Metric
                label="1-yil tushumi"
                value={formatMoney(preview.years[0].revenue)}
              />
              <Metric
                label="1-yil sof foydasi"
                value={formatMoney(preview.years[0].netProfit)}
              />
              <Metric
                label="NPV"
                value={formatMoney(preview.npv)}
                note="Loyiha sof foydasi (bugungi pulda). Musbat bo'lsa — foydali"
              />
              <Metric
                label="IRR"
                value={
                  preview.irr === null
                    ? "—"
                    : `${formatNumber(preview.irr)}%`
                }
                note="Loyiha yillik daromadliligi. Kredit foizidan yuqori bo'lsa yaxshi"
              />
              <Metric
                label="Qoplanish"
                value={
                  preview.paybackPeriodYears === null
                    ? "—"
                    : `${formatNumber(preview.paybackPeriodYears)} yil`
                }
                note="Sarflangan pul shuncha yilda qaytadi"
              />
              <Metric
                label="O'rtacha DSCR"
                value={
                  preview.averageDscr === null
                    ? "—"
                    : formatNumber(preview.averageDscr)
                }
                note="Kredit to'lovini qoplash qobiliyati. 1,2 dan yuqori bo'lishi kerak"
              />
              {preview.monthlyPayment > 0 ? (
                <Metric
                  label="Oylik to'lov"
                  value={formatMoney(preview.monthlyPayment)}
                />
              ) : null}
            </dl>
          ) : (
            <p className="mt-2 text-xs text-muted leading-relaxed">
              Mahsulot narxi, yillik hajm va investitsiya summasini kiritganingizdan
              so&apos;ng ko&apos;rsatkichlar shu yerda darhol hisoblanadi.
            </p>
          )}
        </div>

        {readiness ? (
          <div className="mt-4">
            <ReadinessPanel results={readiness} compact />
          </div>
        ) : null}
      </aside>
    </div>
  );
}

function Metric({
  label,
  value,
  note,
}: {
  label: string;
  value: string;
  note?: string;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <dt className="text-muted text-xs">{label}</dt>
        <dd className="font-semibold tabular-nums text-right">{value}</dd>
      </div>
      {note ? (
        <p className="text-[11px] leading-snug text-muted">{note}</p>
      ) : null}
    </div>
  );
}

function Section({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h2 className="text-xl font-bold">{title}</h2>
      {note ? <p className="mt-1 text-sm text-muted">{note}</p> : null}
      <div className="mt-6 space-y-4">{children}</div>
    </div>
  );
}
