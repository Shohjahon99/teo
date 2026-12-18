"use client";

import { useRouter } from "next/navigation";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import {
  CheckboxField,
  NumberField,
  SelectField,
  TextArea,
  TextField,
} from "./Fields";
import { ReadinessPanel } from "./ReadinessPanel";
import { applyFix, suggestDscrFixes } from "@/lib/advisor";
import AuthForm from "@/components/AuthForm";
import { checkBankReadiness } from "@/lib/bank-rules";
import { DEFAULT_INPUT } from "@/lib/default-input";
import { calculateFinancials, VAT_RATE } from "@/lib/finance";
import { formatMoney, formatNumber } from "@/lib/labels";
import type { CompanyLookup } from "@/lib/orginfo";
import type {
  ApplicantType,
  AssetCategory,
  PlanInput,
  TaxRegime,
} from "@/lib/types";

const ASSET_OPTIONS: { value: AssetCategory; label: string }[] = [
  { value: "equipment", label: "Uskuna" },
  { value: "building", label: "Bino, inshoot" },
  { value: "other", label: "Transport, boshqa" },
  { value: "working", label: "Aylanma mablag'" },
];

/** Mavsumiylik andozalari — 1-yil oylari bo'yicha sotuv ulushi, %. */
const SEASON_PRESETS: { label: string; values: number[] }[] = [
  { label: "Teng", values: [] },
  {
    label: "Asta-sekin o'sish",
    values: [4, 5, 6, 7, 8, 9, 9, 10, 10, 10, 11, 11],
  },
];

const STEPS = ["Kompaniya", "Loyiha", "Investitsiya", "Xarajatlar"];

const APPLICANTS: { value: ApplicantType; label: string; note: string }[] = [
  { value: "company", label: "Tashkilot", note: "MChJ, AJ, oilaviy korxona, fermer xo'jaligi" },
  { value: "entrepreneur", label: "YTT", note: "Yakka tartibdagi tadbirkor" },
  { value: "individual", label: "Jismoniy shaxs", note: "Ro'yxatdan o'tmagan yoki o'zini o'zi band qilgan" },
];

// Har bir turga mos boshlang'ich shakl va soliq rejimi.
const APPLICANT_DEFAULTS: Record<ApplicantType, { legalForm: string; taxRegime: TaxRegime }> = {
  company: { legalForm: "MChJ", taxRegime: "general" },
  entrepreneur: { legalForm: "Yakka tartibdagi tadbirkor", taxRegime: "turnover" },
  individual: { legalForm: "Jismoniy shaxs", taxRegime: "fixed" },
};

const COMPANY_FORMS = ["MChJ", "Oilaviy korxona", "Fermer xo'jaligi", "AJ", "Dehqon xo'jaligi"];

export default function Wizard({
  template,
  templateTitle,
  replaces,
}: {
  /** Katalogdagi namuna: forma shu qiymatlar bilan ochiladi. */
  template?: Partial<PlanInput>;
  templateTitle?: string;
  /** Mutaxassis so'ragan tuzatish: shu hujjat o'rniga bepul yangisi yaratiladi. */
  replaces?: string;
}) {
  const [step, setStep] = useState(0);
  const [input, setInput] = useState<PlanInput>(() => ({
    ...DEFAULT_INPUT,
    ...template,
  }));
  const applicant: ApplicantType = input.applicantType ?? "company";
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lookup, setLookup] = useState<{
    loading: boolean;
    error?: string;
    company?: CompanyLookup;
  }>({ loading: false });
  const router = useRouter();

  function set<K extends keyof PlanInput>(key: K, value: PlanInput[K]) {
    setInput((prev) => ({ ...prev, [key]: value }));
  }

  // Yangi qadam tepasidan boshlansin.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [step]);

  const totalInvestment = input.investmentItems.reduce(
    (sum, item) => sum + (item.amount || 0),
    0
  );
  // O'z mablag'i so'ralmaydi: investitsiyadan kreditni ayirib hisoblanadi.
  const ownFundsAuto = Math.max(totalInvestment - input.loanAmount, 0);
  const planInput = useMemo(
    () => ({ ...input, ownFunds: ownFundsAuto }),
    [input, ownFundsAuto]
  );
  const energyTotal =
    input.electricityKwh * input.electricityPrice +
    input.waterM3 * input.waterPrice +
    input.gasM3 * input.gasPrice;
  const collateralTotal = input.collateralItems.reduce(
    (sum, item) => sum + (item.value || 0),
    0
  );

  const preview = useMemo(() => {
    if (
      planInput.unitPrice <= 0 ||
      planInput.annualVolume <= 0 ||
      totalInvestment <= 0
    ) {
      return null;
    }
    try {
      return calculateFinancials(planInput);
    } catch {
      return null;
    }
  }, [planInput, totalInvestment]);

  const readiness = useMemo(
    () => (preview ? checkBankReadiness(planInput, preview) : null),
    [planInput, preview]
  );

  // Takliflar ko'p qayta hisob talab qiladi — kiritishni sekinlashtirmaslik uchun kechiktirilgan qiymat.
  const deferredInput = useDeferredValue(planInput);
  const fixes = useMemo(
    () =>
      preview && preview.minDscr !== null ? suggestDscrFixes(deferredInput) : [],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [deferredInput, preview?.minDscr]
  );
  const seasonTotal = input.seasonality.reduce((a, b) => a + (b || 0), 0);
  const lowestCash = preview?.monthlyCashFlow?.length
    ? preview.monthlyCashFlow.reduce((min, m) =>
        m.closingCash < min.closingCash ? m : min
      )
    : null;

  const stepErrors = useMemo<string[]>(() => {
    const errors: string[] = [];
    if (step === 0) {
      if (!input.companyName.trim())
        errors.push(
          applicant === "company"
            ? "Tashkilot nomini kiriting"
            : "Familiya, ism va otasining ismini kiriting"
        );
      if (!input.industry.trim()) errors.push("Faoliyat sohasini kiriting");
    }
    if (step === 1) {
      if (!input.projectName.trim()) errors.push("Loyiha nomini kiriting");
      if (!input.projectDescription.trim())
        errors.push("Nima qilmoqchi ekaningizni yozing");
      if (!input.productName.trim()) errors.push("Mahsulot nomini kiriting");
      if (input.unitPrice <= 0) errors.push("Birlik narxini kiriting");
      if (input.annualVolume <= 0) errors.push("Yillik hajmni kiriting");
      if (!input.targetCustomers.trim()) errors.push("Kim sotib olishini yozing");
    }
    if (step === 2) {
      if (totalInvestment <= 0)
        errors.push("Kamida bitta investitsiya moddasini kiriting");
      if (input.loanAmount > totalInvestment)
        errors.push("Kredit investitsiya summasidan katta bo'lmasligi kerak");
      if (input.gracePeriodMonths >= input.loanTermMonths)
        errors.push("Imtiyozli davr kredit muddatidan qisqa bo'lishi kerak");
    }
    return errors;
  }, [step, input, totalInvestment, applicant]);

  /** Tashkilot / YTT / jismoniy shaxs almashtirilganda shakl va soliq rejimi moslashadi. */
  function chooseApplicant(type: ApplicantType) {
    if (type === applicant) return;
    const d = APPLICANT_DEFAULTS[type];
    setLookup({ loading: false });
    setInput((prev) => ({
      ...prev,
      applicantType: type,
      legalForm:
        type === "company" && COMPANY_FORMS.includes(prev.legalForm)
          ? prev.legalForm
          : d.legalForm,
      taxRegime: d.taxRegime,
      // Shaxs uchun tashkilot rekvizitlari kerak emas.
      ...(type === "company" ? {} : { charterCapital: 0, founders: "", director: "" }),
      ...(type === "individual" ? { stir: "", registration: "" } : {}),
    }));
  }

  /** STIR bo'yicha orginfo.uz dan rekvizitlarni olib, formani to'ldiradi. */
  async function findByStir() {
    if (!/^\d{9}$/.test(input.stir)) {
      setLookup({ loading: false, error: "STIR 9 ta raqamdan iborat bo'lishi kerak" });
      return;
    }
    setLookup({ loading: true });
    try {
      const response = await fetch(`/api/company?stir=${input.stir}`);
      const data = await response.json();
      if (!response.ok) {
        setLookup({ loading: false, error: data?.error ?? "Topilmadi" });
        return;
      }
      const c = data as CompanyLookup;
      // Reyestr ma'lumotlari ustidan yoziladi; faoliyat va manzil esa
      // foydalanuvchi o'zi yozgan bo'lsa, saqlanib qoladi.
      setInput((prev) => ({
        ...prev,
        companyName: c.companyName || prev.companyName,
        legalForm: c.legalForm || prev.legalForm,
        industry: prev.industry.trim() ? prev.industry : c.industry,
        region: prev.region.trim() ? prev.region : c.region,
        foundedYear: c.foundedYear || prev.foundedYear,
        registration: c.registration || prev.registration,
        charterCapital: c.charterCapital || prev.charterCapital,
        director: c.director || prev.director,
        founders: c.founders || prev.founders,
      }));
      setLookup({ loading: false, company: c });
    } catch {
      setLookup({ loading: false, error: "Serverga ulanib bo'lmadi" });
    }
  }

  // Hisob faqat oxirgi qadamda so'raladi; kiritilgan ma'lumotlar saqlanib qoladi.
  const [needAuth, setNeedAuth] = useState(false);

  async function submit() {
    setNeedAuth(false);
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...planInput, replaces }),
      });
      const data = await response.json();
      if (response.status === 401) {
        setNeedAuth(true);
        setSubmitting(false);
        return;
      }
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

  if (needAuth) {
    return (
      <div className="py-10">
        <h2 className="text-center text-xl font-bold">Hujjatni saqlash uchun hisob oching</h2>
        <p className="mx-auto mb-8 mt-2 max-w-md text-center text-sm text-muted">
          Kiritgan ma&apos;lumotlaringiz saqlanib turibdi. Hisob ochilgach, hujjat
          darhol tayyorlanadi va kabinetingizda qoladi.
        </p>
        <AuthForm initialMode="register" onSuccess={() => {
            router.refresh(); // sarlavhadagi "Kirish" → "Kabinet"
            void submit();
          }} />
        <button
          type="button"
          className="mx-auto mt-5 block text-sm font-semibold text-brand hover:underline"
          onClick={() => setNeedAuth(false)}
        >
          ← Formaga qaytish
        </button>
      </div>
    );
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
        {templateTitle ? (
          <p className="mb-5 rounded-lg bg-brand-soft px-4 py-3 text-sm">
            <b>Namuna: {templateTitle}.</b> Raqamlar taxminiy misol. Har birini
            o&apos;z narxlaringizga almashtiring, aks holda hujjat haqiqatga mos
            kelmaydi.
          </p>
        ) : null}
        <ol className="flex flex-wrap gap-1.5 mb-8">
          {STEPS.map((stepName, i) => {
            const name = i === 0 && applicant !== "company" ? "Shaxs" : stepName;
            return (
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
            );
          })}
        </ol>

        {step === 0 && (
          <Section
            title={applicant === "company" ? "Kompaniya" : "Shaxs ma'lumotlari"}
            note={
              applicant === "company"
                ? "STIR kiritsangiz, ma'lumotlar o'zi to'ladi. Bo'lmasa, 4 ta maydonni yozing."
                : "Biznes-reja kim nomidan tayyorlanishini yozing."
            }
          >
            <div>
              <span className="field-label">Biznes-reja kim uchun</span>
              <div className="grid grid-cols-3 gap-2" role="radiogroup">
                {APPLICANTS.map((a) => (
                  <button
                    key={a.value}
                    type="button"
                    role="radio"
                    aria-checked={applicant === a.value}
                    onClick={() => chooseApplicant(a.value)}
                    className={`rounded-lg border px-2 py-2 text-left transition-colors ${
                      applicant === a.value
                        ? "border-brand bg-brand-soft"
                        : "border-line hover:border-brand"
                    }`}
                  >
                    <span className="block text-sm font-semibold">{a.label}</span>
                    <span className="block text-xs text-muted">{a.note}</span>
                  </button>
                ))}
              </div>
            </div>
            {applicant === "company" ? (
            <div className="rounded-lg border border-line bg-surface p-3">
              <span className="field-label">STIR bo&apos;yicha avtomatik to&apos;ldirish</span>
              <p className="field-hint mb-2">
                STIR kiriting — nom, shakl, ro&apos;yxatdan o&apos;tish, ustav fondi,
                rahbar va ta&apos;sischilar orginfo.uz dan olinadi.
              </p>
              <div className="flex gap-2">
                <input
                  className="field-input"
                  inputMode="numeric"
                  placeholder="301234567"
                  value={input.stir}
                  onChange={(e) =>
                    set("stir", e.target.value.replace(/[^\d]/g, "").slice(0, 9))
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      findByStir();
                    }
                  }}
                />
                <button
                  type="button"
                  className="shrink-0 rounded-lg bg-brand px-4 text-sm font-semibold text-white disabled:opacity-50"
                  disabled={lookup.loading || input.stir.length !== 9}
                  onClick={findByStir}
                >
                  {lookup.loading ? "Qidirilmoqda..." : "Topish"}
                </button>
              </div>
              {lookup.error ? (
                <p className="field-hint mt-2 text-red-700">{lookup.error}</p>
              ) : null}
              {lookup.company ? (
                <p className="field-hint mt-2">
                  ✓ orginfo.uz dan to&apos;ldirildi
                  {lookup.company.dataDate
                    ? ` (ma'lumot ${lookup.company.dataDate} holatiga)`
                    : ""}
                  . Pastdagi maydonlarni tekshirib chiqing.{" "}
                  <a
                    href={lookup.company.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="underline"
                  >
                    Manba
                  </a>
                </p>
              ) : null}
              {lookup.company && !lookup.company.active ? (
                <p className="mt-2 rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-xs text-amber-900">
                  Diqqat: tashkilot holati — «{lookup.company.status}». Bank faoliyat
                  yuritmayotgan tashkilotga kredit bermaydi.
                </p>
              ) : null}
            </div>
            ) : null}
            <TextField
              label={applicant === "company" ? "Tashkilot nomi" : "Familiya, ism, otasining ismi"}
              value={input.companyName}
              onChange={(v) => set("companyName", v)}
              example={applicant === "company" ? '"Agro Invest" MChJ' : "Karimov Alisher Shavkatovich"}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              {applicant === "company" ? (
              <SelectField
                label="Korxona shakli"
                value={input.legalForm}
                onChange={(v) => set("legalForm", v)}
                options={[
                  { value: "MChJ", label: "MChJ" },
                  { value: "Oilaviy korxona", label: "Oilaviy korxona" },
                  { value: "Fermer xo'jaligi", label: "Fermer xo'jaligi" },
                  { value: "AJ", label: "Aksiyadorlik jamiyati" },
                  { value: "Dehqon xo'jaligi", label: "Dehqon xo'jaligi" },
                ]}
              />
              ) : null}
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
              <SelectField
                label="Hujjat tili va yozuvi"
                value={
                  input.language === "ru"
                    ? "ru"
                    : input.script === "cyrillic"
                      ? "uz-cyrl"
                      : "uz"
                }
                onChange={(v) =>
                  setInput((prev) => ({
                    ...prev,
                    language: v === "ru" ? "ru" : "uz",
                    script: v === "uz-cyrl" ? "cyrillic" : "latin",
                  }))
                }
                options={[
                  { value: "uz", label: "O'zbek (lotin)" },
                  { value: "uz-cyrl", label: "Ўзбек (кирилл)" },
                  { value: "ru", label: "Русский" },
                ]}
                hint="Tayyor hujjatda yozuvni keyin ham almashtirish mumkin"
              />
            </div>
            <More
              title={applicant === "company" ? "Rekvizitlar va qo'shimcha ma'lumotlar" : "Qo'shimcha ma'lumotlar"}
              note={
                applicant === "company"
                  ? "STIR orqali topilgan bo'lsa, to'lgan. Bo'sh qolganlari hujjatga chiqmaydi."
                  : "Bo'sh qolganlari hujjatga chiqmaydi."
              }
            >
              <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label={applicant === "company" ? "Tashkil topgan yili" : "Faoliyat boshlagan yili"}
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
                {applicant === "entrepreneur" ? (
                  <TextField
                    label="STIR"
                    value={input.stir}
                    onChange={(v) => set("stir", v.replace(/[^\d]/g, "").slice(0, 9))}
                    example="512345678"
                  />
                ) : null}
                {applicant !== "individual" ? (
                <TextField
                  label={
                    applicant === "company"
                      ? "Davlat ro'yxatidan o'tgan sana va raqami"
                      : "YTT sifatida ro'yxatdan o'tgan sana va raqami"
                  }
                  value={input.registration}
                  onChange={(v) => set("registration", v)}
                  example="№ 1234-56, 15.03.2019"
                />
                ) : null}
                {applicant === "company" ? (
                <>
                <NumberField
                  label="Ustav fondi"
                  value={input.charterCapital}
                  onChange={(v) => set("charterCapital", v)}
                  example="50 000 000"
                  money
                />
                <TextField
                  label="Rahbar (direktor)"
                  value={input.director}
                  onChange={(v) => set("director", v)}
                  example="Aliyev Vali Karimovich"
                />
                </>
                ) : null}
              </div>
                {applicant === "company" ? (
                <TextArea
                  label="Ta'sischilar va ulushlari"
                  value={input.founders}
                  onChange={(v) => set("founders", v)}
                  rows={2}
                  example="Aliyev V.K. — 70%, Karimova D.S. — 30%"
                />
                ) : null}
                <TextField
                  label={applicant === "individual" ? "Bank hisob raqami (ixtiyoriy)" : "Bank rekvizitlari"}
                  value={input.bankDetails}
                  onChange={(v) => set("bankDetails", v)}
                  example="h/r 2020 8000 1234 5678 9001, MFO 01234, «Agrobank» ATB"
                />
            </More>
          </Section>
        )}

        {step === 1 && (
          <Section
            title="Loyiha va mahsulot"
            note="Nima qilmoqchisiz va nima sotasiz? Barcha hisob-kitob shu raqamlardan boshlanadi."
          >
            <TextField
              label="Loyiha nomi"
              value={input.projectName}
              onChange={(v) => set("projectName", v)}
              example="Yangi non ishlab chiqarish liniyasini tashkil etish"
            />
            <TextArea
              label="Nima qilmoqchisiz"
              value={input.projectDescription}
              onChange={(v) => set("projectDescription", v)}
              rows={6}
              example="Turkiyadan avtomatik non liniyasi olamiz, binoni ta'mirlaymiz, 2 ta yuk mashinasi sotib olamiz. Ishni 10 oyda tugatamiz."
              hint="Eng muhim maydon. Qanchalik ko'p yozsangiz, hujjat shunchalik aniq bo'ladi."
            />
            <TextField
              label="Mahsulot / xizmat nomi"
              value={input.productName}
              onChange={(v) => set("productName", v)}
              example="Bug'doy noni, 600 gramm"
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

            <TextArea
              label="Kim sotib oladi"
              value={input.targetCustomers}
              onChange={(v) => set("targetCustomers", v)}
              rows={4}
              example="Shahardagi do'konlar, kafelar va oddiy xaridorlar."
            />
            <More
              title="Qo'shimcha (ixtiyoriy)"
              note="Bo'sh qoldirsangiz, AI loyiha tavsifidan xulosa qiladi — raqam yoki nom o'ylab topmaydi. Yozsangiz, hujjat aniqroq bo'ladi."
            >
            <TextArea
              label="Nima uchun bu loyiha kerak"
              value={input.projectGoal}
              onChange={(v) => set("projectGoal", v)}
              rows={3}
              example="Shahrimizda sifatli nonga talab katta. Biz shu talabni qondirmoqchimiz va ishlab chiqarishni ko'paytirmoqchimiz."
            />
            <TextArea
              label="Mahsulot qanday"
              value={input.productDescription}
              onChange={(v) => set("productDescription", v)}
              rows={5}
              example="Oliy navli undan pishiriladi, paketda sotiladi, 3 kun buzilmaydi."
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
            <NumberField
              label="Loyiha necha oyda tugaydi"
              value={input.implementationMonths}
              onChange={(v) => set("implementationMonths", v)}
              example="10"
              suffix="oy"
            />
            <div className="border-t border-line pt-5">
              <span className="field-label">1-yilda sotuv oylar bo&apos;yicha</span>
              <p className="field-hint mb-2">
                Loyiha ishga tushgandan keyingi har bir oyda yillik hajmning necha
                foizi sotiladi. Mavsumiy mahsulot yoki asta-sekin mijoz
                yig&apos;ilishi bo&apos;lsa, o&apos;zgartiring — bank 1-yil oylik pul
                oqimini shu bo&apos;yicha ko&apos;radi.
              </p>
              <div className="mb-2 flex flex-wrap gap-2">
                {SEASON_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    className="rounded-md border border-line bg-white px-2.5 py-1 text-xs font-medium hover:bg-slate-50"
                    onClick={() => set("seasonality", preset.values)}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                {Array.from({ length: 12 }, (_, i) => (
                  <label key={i} className="block">
                    <span className="text-xs text-muted">{i + 1}-oy</span>
                    <input
                      className="field-input !px-2 !py-1 text-sm"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      value={
                        input.seasonality.length === 12
                          ? input.seasonality[i]
                          : formatNumber(100 / 12).replace(",", ".")
                      }
                      onChange={(e) => {
                        const base =
                          input.seasonality.length === 12
                            ? [...input.seasonality]
                            : Array.from({ length: 12 }, () => Number((100 / 12).toFixed(2)));
                        base[i] = Math.max(Number(e.target.value) || 0, 0);
                        set("seasonality", base);
                      }}
                    />
                  </label>
                ))}
              </div>
              {input.seasonality.length === 12 &&
              Math.abs(seasonTotal - 100) > 0.5 ? (
                <p className="field-hint mt-1 text-amber-800">
                  Yig&apos;indi {formatNumber(seasonTotal)}% — hisobda 100% ga
                  moslashtiriladi.
                </p>
              ) : null}
            </div>
            </More>
          </Section>
        )}

        {step === 2 && (
          <Section
            title="Investitsiya va kredit"
            note="Pul nimalarga sarflanadi va bankdan qancha so'raysiz? O'z mablag'ingiz avtomatik hisoblanadi."
          >
            <div>
              <span className="field-label">Investitsiya tarkibi</span>
              <div className="space-y-2">
                {input.investmentItems.map((item, idx) => (
                  <div key={idx} className="flex flex-wrap gap-2 sm:flex-nowrap">
                    <input
                      className="field-input min-w-0 flex-1 basis-full sm:basis-auto"
                      value={item.name}
                      placeholder="Xarajat nomi"
                      onChange={(e) => {
                        const items = [...input.investmentItems];
                        items[idx] = { ...items[idx], name: e.target.value };
                        set("investmentItems", items);
                      }}
                    />
                    <select
                      className="field-select w-40"
                      aria-label="Modda turi"
                      value={item.category ?? "equipment"}
                      onChange={(e) => {
                        const items = [...input.investmentItems];
                        items[idx] = {
                          ...items[idx],
                          category: e.target.value as AssetCategory,
                        };
                        set("investmentItems", items);
                      }}
                    >
                      {ASSET_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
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
                      { name: "", amount: 0, category: "equipment" },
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
              <p className="field-hint mt-1">
                Turi amortizatsiyani (bino 5%, uskuna 15%, boshqa 20% yiliga),
                mol-mulk solig&apos;ini va ta&apos;mirlash me&apos;yorlarini belgilaydi.
                Aylanma mablag&apos; amortizatsiya qilinmaydi.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <NumberField
                label="O'z mablag'ingiz"
                value={ownFundsAuto}
                // O'z mablag'i va kredit bog'langan: yig'indisi doim investitsiyaga teng.
                onChange={(v) =>
                  set(
                    "loanAmount",
                    Math.max(totalInvestment - Math.min(Math.max(v, 0), totalInvestment), 0)
                  )
                }
                example="600 000 000"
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
            </div>
            {totalInvestment > 0 ? (
              input.loanAmount > totalInvestment ? (
                <p className="text-sm rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-amber-900">
                  Kredit investitsiya summasidan ({formatMoney(totalInvestment)}) katta
                  bo&apos;lishi mumkin emas.
                </p>
              ) : (
                <p
                  className={`text-sm rounded-lg px-3 py-2 ${
                    ownFundsAuto / totalInvestment < 0.25
                      ? "bg-amber-50 border border-amber-200 text-amber-900"
                      : "bg-brand-soft"
                  }`}
                >
                  O&apos;z mablag&apos;i{" "}
                  <strong className="tabular-nums">
                    {formatNumber((ownFundsAuto / totalInvestment) * 100)}%
                  </strong>
                  , kredit{" "}
                  <strong className="tabular-nums">
                    {formatNumber((input.loanAmount / totalInvestment) * 100)}%
                  </strong>
                  . Birini o&apos;zgartirsangiz, ikkinchisi o&apos;zi moslashadi.
                  {ownFundsAuto / totalInvestment < 0.25
                    ? " Banklar odatda kamida 25% o'z mablag'ini so'raydi."
                    : ""}
                </p>
              )
            ) : null}
            <More
              title="Kredit shartlari (qo'shimcha)"
              note="Standart: imtiyozli davr 6 oy, annuitet to'lov, foiz har oy to'lanadi."
            >
              <div className="grid gap-4 sm:grid-cols-2">
              <NumberField
                label="Imtiyozli davr"
                value={input.gracePeriodMonths}
                onChange={(v) => set("gracePeriodMonths", v)}
                example="9"
                suffix="oy"
                hint="Boshlanishida asosiy qarz to'lanmaydigan davr"
              />
              <SelectField
                label="Qaytarish usuli"
                value={input.repaymentMethod}
                onChange={(v) =>
                  set(
                    "repaymentMethod",
                    v === "differentiated" ? "differentiated" : "annuity"
                  )
                }
                options={[
                  { value: "annuity", label: "Annuitet — har oy teng to'lov" },
                  {
                    value: "differentiated",
                    label: "Differensial — asosiy qarz teng, foiz kamayib boradi",
                  },
                ]}
                hint={
                  preview && preview.monthlyPayment > 0
                    ? `Birinchi to'lov: ${formatMoney(preview.monthlyPayment)} so'm/oy`
                    : undefined
                }
              />
              <SelectField
                label="Imtiyozli davrdagi foiz"
                value={input.graceInterest}
                onChange={(v) =>
                  set("graceInterest", v === "capitalize" ? "capitalize" : "pay")
                }
                options={[
                  { value: "pay", label: "Har oy to'lanadi" },
                  { value: "capitalize", label: "Qarzga qo'shiladi (kapitallashadi)" },
                ]}
                hint={
                  input.graceInterest === "capitalize" &&
                  (preview?.capitalizedInterest ?? 0) > 0
                    ? `Qarzga qo'shiladi: ${formatMoney(preview?.capitalizedInterest ?? 0)} so'm`
                    : undefined
                }
              />
              </div>
            </More>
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

        {step === 3 && (
          <Section
            title="Xarajatlar va soliqlar"
            note="Asosiy xarajatlar. Qolganlari bank me'yorlari bo'yicha avtomatik hisoblanadi."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <NumberField
                label={`O'zgaruvchan xarajat (1 ${input.unitName})`}
                value={input.variableCostPerUnit}
                onChange={(v) => set("variableCostPerUnit", v)}
                example="1950"
                money
                hint="Bitta mahsulotga ketadigan xom ashyo, material, qadoq. Energiya bu yerga kirmaydi"
              />
              <NumberField
                label="Yiliga boshqa doimiy xarajatlar"
                value={input.annualFixedCosts}
                onChange={(v) => set("annualFixedCosts", v)}
                example="240 000 000"
                money
                hint="Ijara, transport, aloqa, kommunal. Energiya, maosh va ta'mirlash pastda alohida"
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
            </div>
            <div className="border-t border-line pt-5 space-y-4">
              <span className="field-label">Soliqlar</span>
              <SelectField
                label="Soliq rejimi"
                value={input.taxRegime}
                onChange={(v) =>
                  set("taxRegime", v === "turnover" || v === "fixed" ? v : "general")
                }
                options={[
                  {
                    value: "general",
                    label: `Umumiy: QQS ${VAT_RATE}% + foyda solig'i`,
                  },
                  { value: "turnover", label: "Aylanmadan olinadigan soliq" },
                  { value: "fixed", label: "Qat'iy soliq (har oy belgilangan summa)" },
                ]}
                hint={
                  input.taxRegime === "turnover"
                    ? "Aylanma solig'i odatda yillik tushumi 1 mlrd so'mgacha bo'lgan korxona va YTT'larga qo'llanadi"
                    : input.taxRegime === "fixed"
                      ? "Soliq idorasi belgilagan oylik summa. Soliqdan ozod bo'lsangiz 0 yozing"
                      : "Korxona QQS to'lovchisi bo'ladi"
                }
              />
              {input.taxRegime === "fixed" ? (
                <NumberField
                  label="Qat'iy soliq summasi"
                  value={input.fixedTaxMonthly ?? 0}
                  onChange={(v) => set("fixedTaxMonthly", v)}
                  example="500 000"
                  suffix="so'm / oy"
                  money
                />
              ) : null}
              {input.taxRegime === "general" ? (
                <CheckboxField
                  label={`Narx va xom ashyo summalarini QQS bilan kiritdim`}
                  checked={input.pricesIncludeVat}
                  onChange={(v) => set("pricesIncludeVat", v)}
                  hint={`Belgilansa, tushum, xom ashyo va energiyadan ${VAT_RATE}% QQS ajratib olinadi — hisobotlarda QQSsiz summalar ko'rsatiladi`}
                />
              ) : null}
            </div>

            <More
              title="Qo'shimcha sozlamalar"
              note="Standart qiymatlar O'zbekiston qoidalari va bank shabloni bo'yicha qo'yilgan. Ishlab chiqarish bo'lsa, energiya sarfini kiriting."
            >
            <div className="border-t border-line pt-5">
              <span className="field-label">Energiya sarfi (1-yil, yillik)</span>
              <p className="field-hint mb-3">
                Ishlab chiqarish hajmi oshgani sari energiya ham shunga mos oshadi.
                Kerak bo&apos;lmaganini 0 qoldiring.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <NumberField
                  label="Elektr energiya"
                  value={input.electricityKwh}
                  onChange={(v) => set("electricityKwh", v)}
                  example="375 000"
                  suffix="kVt·soat"
                />
                <NumberField
                  label="1 kVt·soat narxi"
                  value={input.electricityPrice}
                  onChange={(v) => set("electricityPrice", v)}
                  example="1000"
                  suffix="so'm"
                />
                <NumberField
                  label="Suv"
                  value={input.waterM3}
                  onChange={(v) => set("waterM3", v)}
                  example="1800"
                  suffix="m³"
                />
                <NumberField
                  label="1 m³ suv narxi"
                  value={input.waterPrice}
                  onChange={(v) => set("waterPrice", v)}
                  example="5000"
                  suffix="so'm"
                />
                <NumberField
                  label="Tabiiy gaz"
                  value={input.gasM3}
                  onChange={(v) => set("gasM3", v)}
                  example="20 000"
                  suffix="m³"
                />
                <NumberField
                  label="1 m³ gaz narxi"
                  value={input.gasPrice}
                  onChange={(v) => set("gasPrice", v)}
                  example="1500"
                  suffix="so'm"
                />
              </div>
              {energyTotal > 0 ? (
                <p className="mt-2 text-sm">
                  Energiya, 1-yil:{" "}
                  <strong className="tabular-nums">{formatMoney(energyTotal)}</strong>{" "}
                  so&apos;m
                </p>
              ) : null}
            </div>

            <div className="border-t border-line pt-5">
              <CheckboxField
                label="Boshqa xarajatlarni bank me'yorlari bo'yicha qo'shish"
                checked={input.applyCostNorms}
                onChange={(v) => set("applyCostNorms", v)}
                hint={
                  <>
                    Ehtiyot qismlar (uskunaning 0,6%), uskuna ta&apos;miri (0,5%),
                    bino ta&apos;miri (2%), bank komissiyasi (tushumning 0,03%),
                    kutilmagan xarajatlar (0,1%), marketing (0,5%), sug&apos;urta
                    (kreditning 0,04%).
                    {preview && (preview.years[0].otherCosts ?? 0) > 0 ? (
                      <>
                        {" "}
                        1-yil:{" "}
                        <strong className="tabular-nums">
                          {formatMoney(preview.years[0].otherCosts ?? 0)}
                        </strong>{" "}
                        so&apos;m.
                      </>
                    ) : null}
                  </>
                }
              />
            </div>

              <div className="grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
              <NumberField
                label="Ijtimoiy soliq"
                value={input.socialTaxRate}
                onChange={(v) => set("socialTaxRate", v)}
                example="12"
                suffix="%"
                hint="Ish haqi fondidan to'lanadi. Hozirgi stavka — 12%"
              />
              </div>
              <div className="border-t border-line pt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                {input.taxRegime === "general" ? (
                  <NumberField
                    label="Foyda solig'i stavkasi"
                    value={input.taxRate}
                    onChange={(v) => set("taxRate", v)}
                    example="15"
                    suffix="%"
                    hint="Korxona foydasidan to'lanadigan soliq"
                  />
                ) : input.taxRegime === "turnover" ? (
                  <NumberField
                    label="Aylanma solig'i stavkasi"
                    value={input.turnoverTaxRate}
                    onChange={(v) => set("turnoverTaxRate", v)}
                    example="4"
                    suffix="%"
                    hint="Sotuvdan tushgan pulning shu foizi to'lanadi"
                  />
                ) : null}
                <NumberField
                  label="Mol-mulk solig'i"
                  value={input.propertyTaxRate}
                  onChange={(v) => set("propertyTaxRate", v)}
                  example="1,5"
                  suffix="%"
                  hint="Bino va inshootlarning qoldiq qiymatidan, yiliga"
                />
              </div>
              </div>
            <div className="grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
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
            </More>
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
                label={preview.vatExcluded ? "1-yil tushumi (QQSsiz)" : "1-yil tushumi"}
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
              {preview.minDscr !== null ? (
                <Metric
                  label="Minimal DSCR"
                  value={formatNumber(preview.minDscr)}
                  note="Eng og'ir yildagi qoplash qobiliyati — banklar aynan shuni ko'radi"
                />
              ) : null}
              {preview.monthlyPayment > 0 ? (
                <Metric
                  label={
                    input.repaymentMethod === "differentiated"
                      ? "Birinchi oylik to'lov"
                      : "Oylik to'lov"
                  }
                  value={formatMoney(preview.monthlyPayment)}
                />
              ) : null}
              {lowestCash ? (
                <Metric
                  label="1-yil eng past pul qoldig'i"
                  value={formatMoney(lowestCash.closingCash)}
                  note={`${lowestCash.month}-oyda. Manfiy bo'lsa — kassada pul uziladi`}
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
            <ReadinessPanel
              results={readiness}
              compact
              fixes={fixes}
              onApply={(fix) => setInput((prev) => applyFix(prev, fix))}
            />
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

/** Ixtiyoriy maydonlar uchun ochiladigan blok (standart holatda yopiq). */
function More({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <details className="group rounded-lg border border-line">
      <summary className="flex cursor-pointer select-none items-center justify-between px-3 py-2.5 text-sm font-semibold">
        {title}
        <span className="text-muted transition-transform group-open:rotate-90">›</span>
      </summary>
      <div className="space-y-4 border-t border-line p-3">
        {note ? <p className="field-hint !mt-0">{note}</p> : null}
        {children}
      </div>
    </details>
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
