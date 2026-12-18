import { DEFAULT_INPUT } from "./default-input";
import type { InvestmentItem, PlanInput } from "./types";

/**
 * Sohalar bo'yicha namunalar. Formani oldindan to'ldiradi; raqamlar — o'rtacha
 * taxminiy misol, foydalanuvchi ularni o'z narxlariga almashtirishi shart.
 */

export const CATEGORIES = [
  "Ishlab chiqarish",
  "Qishloq xo'jaligi",
  "Xizmatlar",
  "Savdo va ta'lim",
] as const;
export type Category = (typeof CATEGORIES)[number];

export interface PlanTemplate {
  slug: string;
  category: Category;
  title: string;
  /** Katalog kartasi va qidiruv tizimlari uchun qisqa tavsif. */
  summary: string;
  /** Raqamlarni almashtirishda nimaga e'tibor berish kerak. */
  checklist: string[];
  input: Partial<PlanInput>;
}

const mln = 1_000_000;

function invest(
  equipment: number,
  building: number,
  working: number,
  equipmentName = "Uskuna va jihozlar",
  buildingName = "Bino ta'miri va tayyorlash"
): InvestmentItem[] {
  return [
    { name: equipmentName, amount: equipment * mln, category: "equipment" as const },
    { name: buildingName, amount: building * mln, category: "building" as const },
    { name: "Aylanma mablag'", amount: working * mln, category: "working" as const },
  ].filter((item) => item.amount > 0);
}

/** Yillik aylanmasi 1 mlrd so'mgacha bo'lgan YTT namunasi uchun umumiy maydonlar. */
const SOLE: Partial<PlanInput> = {
  applicantType: "entrepreneur",
  legalForm: "Yakka tartibdagi tadbirkor",
  taxRegime: "turnover",
};

export const TEMPLATES: PlanTemplate[] = [
  {
    slug: "non-sexi",
    category: "Ishlab chiqarish",
    title: "Non sexi",
    summary: "Kuniga o'rtacha 800 dona non yopadigan kichik sex: pech, xamir qorish mashinasi va yetkazib berish.",
    checklist: ["Un va gaz narxini hududingiz bo'yicha aniqlang", "Do'konlar bilan oldindan kelishuv oling", "Sanitariya talablariga mos bino toping"],
    input: {
      industry: "Non va non mahsulotlari ishlab chiqarish",
      projectName: "Non sexini tashkil etish",
      projectDescription: "Kuniga o'rtacha 800 dona non yopadigan sex ochiladi. Pech, xamir qorish mashinasi va stollar sotib olinadi, bino ta'mirlanadi. Tayyor non yaqin atrofdagi do'kon va oshxonalarga har kuni yetkaziladi.",
      productName: "Issiq non", unitName: "dona", unitPrice: 4000, annualVolume: 290000, variableCostPerUnit: 2200,
      targetCustomers: "Mahalladagi aholi, oziq-ovqat do'konlari, oshxona va choyxonalar",
      investmentItems: invest(200, 60, 40, "Pech va xamir qorish uskunalari"), loanAmount: 200 * mln,
      newEmployees: 5, averageSalary: 4 * mln, annualFixedCosts: 48 * mln,
    },
  },
  {
    slug: "qandolat-sexi",
    category: "Ishlab chiqarish",
    title: "Qandolatxona",
    summary: "Buyurtma asosida tort va shirinliklar tayyorlaydigan sex.",
    checklist: ["Sovitish jihozlari quvvatini hisoblang", "Bayram oylarida talab oshishini hisobga oling", "Masalliqlar narxini yetkazib beruvchidan yozma oling"],
    input: {
      ...SOLE,
      industry: "Qandolat mahsulotlari ishlab chiqarish",
      projectName: "Qandolatxona ochish",
      projectDescription: "Tort va pirojniylar tayyorlaydigan sex ochiladi. Konveksion pech, mikser va sovitkichlar olinadi. Mahsulot buyurtma bo'yicha hamda kafelar orqali sotiladi.",
      productName: "Tort", unitName: "dona", unitPrice: 130000, annualVolume: 5700, variableCostPerUnit: 62000,
      targetCustomers: "Oilaviy bayram uchun buyurtma beruvchilar, kafe va restoranlar",
      investmentItems: invest(150, 40, 30, "Pech, mikser va sovitkichlar"), loanAmount: 150 * mln,
      newEmployees: 4, averageSalary: 4 * mln, annualFixedCosts: 42 * mln,
    },
  },
  {
    slug: "tikuv-sexi",
    category: "Ishlab chiqarish",
    title: "Tikuv sexi",
    summary: "Maktab formasi va ish kiyimi tikadigan 15 kishilik sex.",
    checklist: ["Mato narxi va yetkazish muddatini aniqlang", "Mavsumiy talabni (avgust-sentabr) hisobga oling", "Maktab va korxonalar bilan dastlabki kelishuv oling"],
    input: {
      industry: "Tikuvchilik",
      projectName: "Tikuv sexini tashkil etish",
      projectDescription: "Maktab formasi va ish kiyimi tikadigan sex ochiladi. 15 ta tikuv mashinasi, bichish stoli va dazmol uskunalari olinadi. Mahsulot ulgurji xaridorlarga va to'g'ridan-to'g'ri korxonalarga sotiladi.",
      productName: "Maktab formasi", unitName: "komplekt", unitPrice: 200000, annualVolume: 14000, variableCostPerUnit: 112000,
      targetCustomers: "Maktab o'quvchilarining ota-onalari, ulgurji savdogarlar, korxonalar",
      investmentItems: invest(300, 70, 130, "Tikuv mashinalari va dazmol uskunalari"), loanAmount: 340 * mln,
      newEmployees: 15, averageSalary: 4 * mln, annualFixedCosts: 60 * mln,
    },
  },
  {
    slug: "mebel-sexi",
    category: "Ishlab chiqarish",
    title: "Mebel sexi",
    summary: "Oshxona va yotoqxona mebelini buyurtma asosida yasaydigan sex.",
    checklist: ["LDSP va furnitura narxini yangilang", "Bitta buyurtmaning o'rtacha summasini aniqlang", "O'rnatish va yetkazish xarajatini qo'shing"],
    input: {
      industry: "Mebel ishlab chiqarish",
      projectName: "Mebel sexini tashkil etish",
      projectDescription: "Buyurtma asosida oshxona va yotoqxona mebeli yasaydigan sex ochiladi. Kesish va qirra yopishtirish stanoklari olinadi. Buyurtmalar ijtimoiy tarmoq va qurilish do'konlari orqali yig'iladi.",
      productName: "Mebel komplekti", unitName: "komplekt", unitPrice: 5 * mln, annualVolume: 300, variableCostPerUnit: 2.75 * mln,
      targetCustomers: "Yangi uyga ko'chayotgan oilalar, ofislar, quruvchi pudratchilar",
      investmentItems: invest(280, 50, 70, "Kesish va qirra yopishtirish stanoklari"), loanAmount: 280 * mln,
      newEmployees: 5, averageSalary: 5 * mln, annualFixedCosts: 54 * mln,
    },
  },
  {
    slug: "issiqxona",
    category: "Qishloq xo'jaligi",
    title: "Issiqxona (pomidor)",
    summary: "Taxminan yarim gektarli issiqxonada pomidor yetishtirish va ulgurji sotish.",
    checklist: ["Isitish xarajatini eng sovuq oylar bo'yicha hisoblang", "Suv manbai va yer hujjatini tayyorlang", "Qish va yoz narxi farqini hisobga oling"],
    input: {
      industry: "Issiqxona sabzavotchiligi",
      projectName: "Issiqxonada pomidor yetishtirish",
      projectDescription: "Taxminan 0,5 gektar maydonda issiqxona quriladi, tomchilatib sug'orish va isitish tizimi o'rnatiladi. Pomidor ulgurji bozorlarga va eksport qiluvchilarga sotiladi.",
      productName: "Pomidor", unitName: "kg", unitPrice: 10000, annualVolume: 130000, variableCostPerUnit: 3600,
      seasonality: [12, 13, 14, 13, 11, 7, 3, 2, 3, 5, 7, 10],
      targetCustomers: "Ulgurji bozorlar, supermarketlar, eksport qiluvchi korxonalar",
      investmentItems: invest(250, 650, 100, "Sug'orish va isitish tizimi", "Issiqxona qurilishi"), loanAmount: 600 * mln, loanTermMonths: 60,
      newEmployees: 6, averageSalary: 3.5 * mln, annualFixedCosts: 40 * mln,
    },
  },
  {
    slug: "sut-fermasi",
    category: "Qishloq xo'jaligi",
    title: "Sut fermasi",
    summary: "30 bosh sog'in sigirli ferma: sut yetishtirish va qayta ishlovchiga topshirish.",
    checklist: ["Yem-xashak narxini yillik zaxira bo'yicha hisoblang", "Veterinariya xizmatini rejalashtiring", "Sut qabul qiluvchi bilan shartnoma tuzing"],
    input: {
      industry: "Chorvachilik, sut yetishtirish",
      projectName: "Sut fermasini tashkil etish",
      projectDescription: "30 bosh sog'in sigir sotib olinadi, molxona ta'mirlanadi va sog'ish uskunasi o'rnatiladi. Sut har kuni qayta ishlash korxonasiga topshiriladi.",
      productName: "Sigir suti", unitName: "litr", unitPrice: 8500, annualVolume: 150000, variableCostPerUnit: 4200,
      targetCustomers: "Sut qayta ishlash korxonalari, do'konlar, mahalliy aholi",
      investmentItems: [
        { name: "Sog'in sigirlar", amount: 600 * mln, category: "other" },
        { name: "Molxona ta'miri", amount: 120 * mln, category: "building" },
        { name: "Sog'ish va sovitish uskunasi", amount: 110 * mln, category: "equipment" },
        { name: "Aylanma mablag'", amount: 70 * mln, category: "working" },
      ],
      loanAmount: 500 * mln, loanTermMonths: 60,
      newEmployees: 4, averageSalary: 3.5 * mln, annualFixedCosts: 30 * mln,
    },
  },
  {
    slug: "asalchilik",
    category: "Qishloq xo'jaligi",
    title: "Asalchilik",
    summary: "100 ta asalari oilasi bilan asal yetishtirish va qadoqlab sotish.",
    checklist: ["Ko'chma asalarichilik yo'nalishini rejalashtiring", "Hosil ob-havoga bog'liq: ehtiyot hajm bilan hisoblang", "Laboratoriya xulosasini oling"],
    input: {
      ...SOLE,
      industry: "Asalarichilik",
      projectName: "Asalchilik xo'jaligini tashkil etish",
      projectDescription: "100 ta asalari oilasi va zamonaviy uyalar sotib olinadi. Asal ajratib olinadi, shisha idishga qadoqlanadi va do'kon hamda yarmarkalarda sotiladi.",
      productName: "Tabiiy asal", unitName: "kg", unitPrice: 90000, annualVolume: 2000, variableCostPerUnit: 24000,
      seasonality: [5, 5, 4, 4, 6, 12, 14, 14, 12, 9, 8, 7],
      targetCustomers: "Tabiiy mahsulot xaridorlari, do'konlar, sovg'a to'plamlari tayyorlovchilar",
      investmentItems: invest(120, 0, 20, "Asalari oilalari, uyalar va asal ajratkich"), loanAmount: 95 * mln,
      newEmployees: 1, averageSalary: 3.5 * mln, annualFixedCosts: 12 * mln,
    },
  },
  {
    slug: "parrandachilik",
    category: "Qishloq xo'jaligi",
    title: "Tuxum yo'nalishidagi parrandachilik",
    summary: "4 000 bosh tovuqli ferma: tuxum yetishtirish va ulgurji sotish.",
    checklist: ["Yem narxi xarajatning asosiy qismi: shartnoma narxini oling", "Veterinariya va emlash rejasini tuzing", "Elektr uzilishi uchun zaxira manba ko'zda tuting"],
    input: {
      industry: "Parrandachilik",
      projectName: "Tuxum yetishtirish fermasini tashkil etish",
      projectDescription: "4 000 bosh tuxum beruvchi tovuq uchun qafasli ferma jihozlanadi. Tuxum saralanib, do'kon va ulgurji xaridorlarga yetkaziladi.",
      productName: "Tovuq tuxumi", unitName: "dona", unitPrice: 1500, annualVolume: 1000000, variableCostPerUnit: 1000,
      targetCustomers: "Oziq-ovqat do'konlari, ulgurji savdogarlar, qandolatxonalar",
      investmentItems: invest(380, 170, 100, "Qafas, sug'orish tizimi va tovuqlar", "Parrandaxona ta'miri"), loanAmount: 400 * mln, loanTermMonths: 48,
      newEmployees: 3, averageSalary: 3.5 * mln, annualFixedCosts: 30 * mln,
    },
  },
  {
    slug: "avtoyuvish",
    category: "Xizmatlar",
    title: "Avtomobil yuvish shoxobchasi",
    summary: "3 postli avtoyuvish: kuniga o'rtacha 30 ta mashina.",
    checklist: ["Suv va oqova bo'yicha ruxsatni aniqlang", "Yo'l bo'yidagi oqimni bir hafta sanab chiqing", "Qish oylarida tushum pasayishini hisobga oling"],
    input: {
      ...SOLE,
      industry: "Avtomobillarga xizmat ko'rsatish",
      projectName: "Avtomobil yuvish shoxobchasini ochish",
      projectDescription: "3 postli avtomobil yuvish shoxobchasi ochiladi. Yuqori bosimli apparatlar, changyutgichlar va suvni tozalash tizimi o'rnatiladi.",
      productName: "Avtomobil yuvish", unitName: "xizmat", unitPrice: 55000, annualVolume: 11000, variableCostPerUnit: 9000,
      targetCustomers: "Shaxsiy avtomobil egalari, taksi haydovchilari, korxona avtoparklari",
      investmentItems: invest(180, 170, 20, "Yuvish apparatlari va suv tozalash tizimi", "Postlar qurilishi"), loanAmount: 250 * mln,
      newEmployees: 5, averageSalary: 4 * mln, annualFixedCosts: 48 * mln,
    },
  },
  {
    slug: "gozallik-saloni",
    category: "Xizmatlar",
    title: "Go'zallik saloni",
    summary: "6 ustali salon: soch, manikyur va kosmetologiya xizmatlari.",
    checklist: ["Ijara shartnomasini kamida kredit muddatiga oling", "Ustalar bilan foizmi yoki oylikmi, kelishib oling", "Bir kunlik mijoz sonini real baholang"],
    input: {
      ...SOLE,
      industry: "Go'zallik xizmatlari",
      projectName: "Go'zallik salonini ochish",
      projectDescription: "Soch turmaklash, manikyur va kosmetologiya xizmatlari ko'rsatadigan salon ochiladi. Xona ta'mirlanadi, kreslo va jihozlar olinadi.",
      productName: "Salon xizmati", unitName: "xizmat", unitPrice: 130000, annualVolume: 5400, variableCostPerUnit: 24000,
      targetCustomers: "18-50 yoshdagi ayollar, to'y va tadbirga tayyorlanuvchilar",
      investmentItems: invest(110, 90, 30, "Salon jihozlari va kreslolar"), loanAmount: 155 * mln,
      newEmployees: 6, averageSalary: 4.5 * mln, annualFixedCosts: 78 * mln,
    },
  },
  {
    slug: "oquv-markazi",
    category: "Savdo va ta'lim",
    title: "O'quv markazi",
    summary: "Til va IT yo'nalishidagi markaz: bir vaqtda 150 nafar o'quvchi.",
    checklist: ["Faoliyat uchun ruxsat yoki xabarnoma talabini tekshiring", "Yozgi oylarda o'quvchi kamayishini hisobga oling", "O'qituvchilar oyligini bozor bo'yicha yozing"],
    input: {
      ...SOLE,
      industry: "Nodavlat ta'lim xizmatlari",
      projectName: "O'quv markazini ochish",
      projectDescription: "Ingliz tili va kompyuter kurslari beriladigan markaz ochiladi. 5 ta xona jihozlanadi, kompyuter va mebel olinadi. Bir vaqtda 150 nafar o'quvchi o'qiydi.",
      productName: "Oylik kurs", unitName: "o'quvchi-oy", unitPrice: 420000, annualVolume: 1800, variableCostPerUnit: 40000,
      seasonality: [9, 9, 9, 9, 8, 6, 6, 7, 10, 9, 9, 9],
      targetCustomers: "Maktab o'quvchilari, abituriyentlar, kasb o'rganuvchi yoshlar",
      investmentItems: invest(140, 80, 30, "Kompyuter, mebel va proyektorlar"), loanAmount: 170 * mln,
      newEmployees: 6, averageSalary: 5 * mln, annualFixedCosts: 110 * mln,
    },
  },
  {
    slug: "oziq-ovqat-dokoni",
    category: "Savdo va ta'lim",
    title: "Oziq-ovqat do'koni",
    summary: "Mahalla do'koni: kuniga o'rtacha 100 ta xarid.",
    checklist: ["O'rtacha chekni shu hududdagi do'kondan bilib oling", "Muddati o'tadigan tovar zararini hisobga oling", "Kassa va soliq talablarini tekshiring"],
    input: {
      industry: "Chakana savdo, oziq-ovqat",
      projectName: "Oziq-ovqat do'konini ochish",
      projectDescription: "Mahallada oziq-ovqat do'koni ochiladi. Javon, muzlatkich va kassa uskunasi olinadi, boshlang'ich tovar zaxirasi yaratiladi.",
      productName: "O'rtacha xarid", unitName: "chek", unitPrice: 50000, annualVolume: 36500, variableCostPerUnit: 39500,
      targetCustomers: "Atrofdagi 300-500 xonadon aholisi",
      investmentItems: invest(130, 50, 120, "Javon, muzlatkich va kassa uskunasi"), loanAmount: 200 * mln,
      newEmployees: 3, averageSalary: 3.5 * mln, annualFixedCosts: 36 * mln,
    },
  },
];

export function findTemplate(slug: string | undefined): PlanTemplate | undefined {
  return TEMPLATES.find((item) => item.slug === slug);
}

/** Namunaning to'liq kiritmasi; o'z mablag'i — investitsiyadan kreditning qolgani. */
export function templateInput(template: PlanTemplate): PlanInput {
  const merged: PlanInput = { ...DEFAULT_INPUT, ...template.input };
  const total = merged.investmentItems.reduce((sum, item) => sum + item.amount, 0);
  return { ...merged, ownFunds: Math.max(total - merged.loanAmount, 0) };
}
