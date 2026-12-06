import { DEPRECIATION_RATES, VAT_RATE } from "./finance";
import { formatMoney, formatNumber, t } from "./labels";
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
  "executiveSummary",
  "companyOverview",
  "projectDescription",
  "productDescription",
  "marketAnalysis",
  "swotAnalysis",
  "marketingPlan",
  "operationalPlan",
  "organizationalPlan",
  "implementationPlan",
  "legalFramework",
  "investmentCommentary",
  "financialCommentary",
  "efficiencyCommentary",
  "riskAnalysis",
  "socialImpact",
  "conclusion",
] as const;

export type SectionKey = (typeof SECTION_KEYS)[number];

/**
 * Bo'limlar hajmi ~30-40 betlik hujjatga mo'ljallangan. Hajm "suv" bilan emas,
 * har bir bo'limdagi aniq kichik mavzularni batafsil yoritish orqali olinadi —
 * shuning uchun har bir spec mavzularni sanab beradi.
 */
const SECTION_SPECS: Record<
  SectionKey,
  { uz: string; ru: string; words: string }
> = {
  executiveSummary: {
    uz: "Loyiha rezyumesi (bank xodimi birinchi o'qiydigan qisqa bayon): loyihaning mohiyati va tashabbuskori; ishlab chiqariladigan mahsulot va yillik hajm; investitsiya summasi va moliyalashtirish tarkibi (o'z mablag'i, kredit, kredit shartlari); asosiy moliyaviy natijalar (1-yil tushumi va sof foydasi, NPV, IRR, qoplanish muddati, DSCR); yaratiladigan ish o'rinlari; loyihaga berilgan umumiy baho. Faqat berilgan raqamlarni ishlat.",
    ru: "Резюме проекта (краткое изложение, которое банк читает первым): суть проекта и инициатор; продукция и годовой объём; сумма инвестиций и структура финансирования (собственные средства, кредит, его условия); ключевые финансовые результаты (выручка и чистая прибыль 1-го года, NPV, IRR, срок окупаемости, DSCR); создаваемые рабочие места; общая оценка проекта. Используй только приведённые цифры.",
    words: "300-380",
  },
  companyOverview: {
    uz: "Kompaniya haqida ma'lumot: tashkiliy-huquqiy shakl va rekvizitlar, tashkil topgan yili va rivojlanish yo'li, asosiy faoliyat yo'nalishi, joylashuvi va uning afzalliklari (infratuzilma, xom ashyo va bozorga yaqinlik), hozirgi xodimlar va boshqaruv tajribasi, sohadagi o'rni va obro'si, nima uchun aynan shu korxona loyihani amalga oshira oladi.",
    ru: "Сведения о компании: организационно-правовая форма и реквизиты, год основания и путь развития, основное направление деятельности, местоположение и его преимущества (инфраструктура, близость к сырью и рынку), текущий персонал и управленческий опыт, место и репутация в отрасли, почему именно это предприятие способно реализовать проект.",
    words: "260-330",
  },
  projectDescription: {
    uz: "Loyiha tavsifi va maqsadi: loyihaning mohiyati; hal qilinadigan muammo va mavjud ehtiyoj; loyihaning asosiy va qo'shimcha maqsadlari; loyiha doirasida nimalar bajariladi (bino, uskuna, texnologiya, aylanma mablag'); loyiha korxona faoliyatini qanday o'zgartiradi; amalga oshirish muddati va kutilayotgan natijalar (mahsulot hajmi, ish o'rinlari, moliyaviy natija).",
    ru: "Описание и цели проекта: суть проекта; решаемая проблема и существующая потребность; основные и дополнительные цели; что будет сделано в рамках проекта (здание, оборудование, технология, оборотные средства); как проект изменит деятельность предприятия; срок реализации и ожидаемые результаты (объём продукции, рабочие места, финансовый результат).",
    words: "350-450",
  },
  productDescription: {
    uz: "Mahsulot yoki xizmat tavsifi: mahsulotning to'liq tavsifi va qo'llanilishi; texnik va sifat xususiyatlari, qaysi standart va talablarga javob berishi (umumiy ma'noda, raqamsiz); assortiment va qadoqlash; o'lchov birligi, birlik narxi va narx siyosati asoslari; birlik tannarxi va marja; iste'molchi uchun qiymati va raqobatchilardan farqi; mahsulotni keyinchalik rivojlantirish imkoniyatlari.",
    ru: "Описание продукции или услуги: полное описание и область применения; технические и качественные характеристики, каким стандартам и требованиям соответствует (в общем виде, без цифр); ассортимент и упаковка; единица измерения, цена и основы ценовой политики; себестоимость единицы и маржа; ценность для потребителя и отличие от конкурентов; возможности дальнейшего развития продукта.",
    words: "330-420",
  },
  marketAnalysis: {
    uz: "Bozor tahlili: soha va bozorning umumiy holati (respublika va hudud miqyosida, sifat jihatdan); maqsadli mijozlar segmentlari va ularning ehtiyojlari; talabni shakllantiruvchi omillar va mavsumiylik; taklif tomoni — mahalliy ishlab chiqaruvchilar va import; raqobatchilar, ularning kuchli va zaif tomonlari; korxonaning raqobat ustunliklari; rejalashtirilgan sotuv hajmining bozor sig'imiga nisbatan realligi (raqamsiz, sifat jihatdan); bozorga kirish to'siqlari.",
    ru: "Анализ рынка: общее состояние отрасли и рынка (республика и регион, качественно); целевые сегменты клиентов и их потребности; факторы спроса и сезонность; сторона предложения — местные производители и импорт; конкуренты, их сильные и слабые стороны; конкурентные преимущества предприятия; реалистичность планового объёма продаж относительно ёмкости рынка (качественно, без цифр); барьеры входа на рынок.",
    words: "420-520",
  },
  swotAnalysis: {
    uz: "SWOT tahlili. To'rtta abzats yozing, har biri o'z sarlavha so'zi bilan boshlansin: \"Kuchli tomonlar.\", \"Zaif tomonlar.\", \"Imkoniyatlar.\", \"Tahdidlar.\". Har birida loyiha ma'lumotlariga tayangan kamida to'rt-beshta aniq omilni bir butun matn ko'rinishida (ro'yxatsiz) izohlang. Oxirida beshinchi abzatsda kuchli tomonlar va imkoniyatlardan qanday foydalanib, zaif tomonlar va tahdidlarni qanday kamaytirish rejalashtirilganini yozing.",
    ru: "SWOT-анализ. Напиши четыре абзаца, каждый начинается со своего слова-заголовка: «Сильные стороны.», «Слабые стороны.», «Возможности.», «Угрозы.». В каждом поясни связным текстом (без списков) не менее четырёх-пяти конкретных факторов, основанных на данных проекта. В пятом абзаце напиши, как предприятие использует сильные стороны и возможности и снижает влияние слабых сторон и угроз.",
    words: "300-380",
  },
  marketingPlan: {
    uz: "Marketing rejasi: marketing maqsadi; mahsulot siyosati; narx strategiyasi va uning asoslanishi; sotish kanallari (to'g'ridan-to'g'ri, ulgurji, chakana, onlayn — loyihaga mosi); reklama va targ'ibot usullari (onlayn va oflayn); birinchi mijozlarni jalb qilish va doimiy mijozlarni ushlab turish; sotuvni mavsumiylik bo'yicha rejalashtirish; marketing natijalarini nazorat qilish.",
    ru: "Маркетинговый план: цель маркетинга; товарная политика; ценовая стратегия и её обоснование; каналы сбыта (прямые, оптовые, розничные, онлайн — что подходит проекту); методы рекламы и продвижения (онлайн и офлайн); привлечение первых клиентов и удержание постоянных; планирование продаж с учётом сезонности; контроль результатов маркетинга.",
    words: "350-450",
  },
  operationalPlan: {
    uz: "Ishlab chiqarish va operatsion reja: ishlab chiqarish joyi va binolar; texnologik jarayon bosqichma-bosqich; asosiy uskunalar va ularning vazifasi; xom ashyo va materiallar, ularni yetkazib beruvchilar va zaxira siyosati; ishlab chiqarish quvvati va uni o'zlashtirish; energiya, suv va gaz bilan ta'minlash; sifat nazorati tizimi; omborxona va logistika; chiqindilar va ularni qayta ishlash; uskunaga texnik xizmat ko'rsatish.",
    ru: "Производственный и операционный план: место производства и здания; технологический процесс по этапам; основное оборудование и его назначение; сырьё и материалы, поставщики и политика запасов; производственная мощность и её освоение; обеспечение электроэнергией, водой и газом; система контроля качества; склад и логистика; отходы и их переработка; техническое обслуживание оборудования.",
    words: "420-520",
  },
  organizationalPlan: {
    uz: "Tashkiliy reja va kadrlar: boshqaruv tuzilmasi va qaror qabul qilish tartibi; yangi ish o'rinlari va lavozimlar tarkibi; xodimlarga qo'yiladigan malaka talablari; xodimlarni tanlash, o'qitish va malakasini oshirish; mehnatga haq to'lash tizimi va fondi; mehnat sharoitlari va rag'batlantirish; ish rejimi.",
    ru: "Организационный план и персонал: структура управления и порядок принятия решений; новые рабочие места и состав должностей; квалификационные требования; подбор, обучение и повышение квалификации; система и фонд оплаты труда; условия труда и мотивация; режим работы.",
    words: "280-360",
  },
  implementationPlan: {
    uz: "Loyihani amalga oshirish rejasi: loyiha bosqichlari ketma-ketligi — tayyorgarlik va hujjatlarni rasmiylashtirish, kredit olish, bino yoki joyni tayyorlash, uskunalarni xarid qilish va yetkazib berish, montaj va ishga tushirish, xodimlarni yollash va o'qitish, sinov ishlab chiqarishi, to'liq quvvatga chiqish. Har bir bosqichda nima qilinishi va kim javobgarligini yozing. Faqat ma'lumotlarda berilgan umumiy amalga oshirish muddatini keltiring, alohida bosqichlarga oy yoki sana o'ylab topmang.",
    ru: "План реализации проекта: последовательность этапов — подготовка и оформление документов, получение кредита, подготовка здания или помещения, закупка и поставка оборудования, монтаж и пуск, набор и обучение персонала, пробное производство, выход на полную мощность. Для каждого этапа укажи, что делается и кто отвечает. Приводи только общий срок реализации из данных, не выдумывай месяцы или даты отдельных этапов.",
    words: "280-360",
  },
  legalFramework: {
    uz: "Huquqiy asos, ruxsatnomalar va ekologik xavfsizlik: faoliyatning huquqiy asoslari; soha uchun zarur bo'lishi mumkin bo'lgan ruxsatnoma, litsenziya va sertifikatlar (umumiy ma'noda); soliq va mehnat munosabatlari qonunchilikka muvofiq yuritilishi; sanitariya, yong'in xavfsizligi va mehnat muhofazasi talablari; atrof-muhitga ta'sir va uni kamaytirish choralari; chiqindilarni utilizatsiya qilish.",
    ru: "Правовая основа, разрешения и экологическая безопасность: правовые основы деятельности; разрешения, лицензии и сертификаты, которые могут потребоваться для отрасли (в общем виде); ведение налоговых и трудовых отношений в соответствии с законодательством; санитарные требования, пожарная безопасность и охрана труда; воздействие на окружающую среду и меры по его снижению; утилизация отходов.",
    words: "280-360",
  },
  investmentCommentary: {
    uz: "Investitsiya rejasiga izoh: investitsiyaning umumiy tarkibi; har bir xarajat yo'nalishi nima uchun kerak va qanday tanlangani; moliyalashtirish manbalari nisbati va o'z mablag'i ulushining ahamiyati; kredit shartlari (summa, foiz, muddat, imtiyozli davr, qaytarish usuli); mablag'lardan foydalanish ketma-ketligi; kredit ta'minoti. Berilgan raqamlarni ayni holda ishlat.",
    ru: "Комментарий к инвестиционному плану: общая структура инвестиций; зачем нужно каждое направление затрат и как оно выбрано; соотношение источников финансирования и значение доли собственных средств; условия кредита (сумма, ставка, срок, льготный период, способ погашения); последовательность использования средств; обеспечение кредита. Используй приведённые цифры без изменений.",
    words: "250-320",
  },
  financialCommentary: {
    uz: "Moliyaviy rejaga izoh: tushum prognozining asoslari (narx, hajm, o'sish sur'ati); xarajatlar tarkibi — o'zgaruvchan, doimiy, mehnat haqi, energiya, soliqlar; yillar bo'yicha foyda dinamikasi; amortizatsiya siyosati; birinchi yil oylik pul oqimi va kassa qoldig'i; kredit qaytarish qobiliyati (DSCR) yillar kesimida; pul oqimining barqarorligi. Faqat berilgan raqamlarga tayan.",
    ru: "Комментарий к финансовому плану: основа прогноза выручки (цена, объём, темп роста); структура затрат — переменные, постоянные, оплата труда, энергия, налоги; динамика прибыли по годам; политика амортизации; месячный денежный поток 1-го года и остаток денежных средств; способность обслуживать кредит (DSCR) по годам; устойчивость денежного потока. Опирайся только на приведённые цифры.",
    words: "330-420",
  },
  efficiencyCommentary: {
    uz: "Samaradorlik ko'rsatkichlariga izoh: NPV va u nimani anglatadi; IRR ning diskont stavkasi bilan taqqoslanishi; oddiy va diskontlangan qoplanish muddati; rentabellik indeksi; zararsizlik nuqtasi va rejalashtirilgan hajm bilan taqqoslash; o'rtacha va minimal DSCR; bu ko'rsatkichlar birgalikda bank uchun nimani bildiradi. Faqat berilgan raqamlarni izohla, yangi raqam o'ylab topma.",
    ru: "Комментарий к показателям эффективности: NPV и что он означает; сравнение IRR со ставкой дисконтирования; простой и дисконтированный срок окупаемости; индекс рентабельности; точка безубыточности и сравнение с плановым объёмом; средний и минимальный DSCR; что эти показатели в совокупности означают для банка. Комментируй только приведённые цифры, не придумывай новых.",
    words: "280-360",
  },
  riskAnalysis: {
    uz: "Xavflar tahlili: bozor xavfi, narx va xom ashyo xavfi, moliyaviy va kredit xavfi, operatsion va texnologik xavf, kadrlar xavfi, valyuta xavfi, huquqiy va tartibga solish xavfi, tabiiy va texnogen xavf. Har bir xavf uchun alohida abzatsda uning manbasi, loyihaga ta'siri va kamaytirish choralarini yozing. Eng oxirgi abzatsdagina senariy va zaxira ma'lumotlariga tayanib loyihaning chidamliligini izohlang. Senariy abzatsi butun bo'lim o'rnini bosmasligi kerak.",
    ru: "Анализ рисков: рыночный риск, ценовой и сырьевой риск, финансовый и кредитный риск, операционный и технологический риск, кадровый риск, валютный риск, правовой и регуляторный риск, природные и техногенные риски. Для каждого риска в отдельном абзаце укажи источник, влияние на проект и меры снижения. В последнем абзаце, опираясь на данные сценарного анализа и запаса прочности, поясни, какие отклонения проект способен выдержать.",
    words: "420-520",
  },
  socialImpact: {
    uz: "Ijtimoiy-iqtisodiy samaradorlik: yangi ish o'rinlari va aholi bandligiga ta'siri; hudud iqtisodiyotiga hissasi; byudjetga soliq tushumlari (faqat berilgan raqamlar bilan); mahalliy xom ashyo va yetkazib beruvchilarga ta'siri; import o'rnini bosish yoki eksport imkoniyati (sifat jihatdan); xodimlarning malakasini oshirish; aholi uchun mahsulot mavjudligi.",
    ru: "Социально-экономическая эффективность: новые рабочие места и влияние на занятость; вклад в экономику региона; налоговые поступления в бюджет (только приведённые цифры); влияние на местное сырьё и поставщиков; импортозамещение или экспортный потенциал (качественно); повышение квалификации работников; доступность продукции для населения.",
    words: "230-300",
  },
  conclusion: {
    uz: "Xulosa: loyihaning asosiy ustunliklari; moliyaviy ko'rsatkichlar bo'yicha yakuniy baho; kredit mablag'ini qaytarish manbalari va kafolatlari (pul oqimi, garov); iqtisodiy va ijtimoiy samara; bank uchun yakuniy tavsiya. Oldingi bo'limlarni so'zma-so'z takrorlamang.",
    ru: "Заключение: основные преимущества проекта; итоговая оценка по финансовым показателям; источники и гарантии возврата кредита (денежный поток, залог); экономический и социальный эффект; итоговая рекомендация для банка. Не повторяй предыдущие разделы дословно.",
    words: "250-320",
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
9. Описывая запас прочности, точно указывай его критерий: для большинства факторов граница — обнуление NPV, а для процентной ставки по кредиту — снижение DSCR до 1,2. Не путай эти два критерия.
10. Некоторые текстовые поля (цель проекта, описание продукта, конкуренты, преимущества) могут быть пустыми. Тогда делай осторожные качественные выводы из описания проекта и продукта, но не выдумывай названия конкурентов, числа или факты, которых нет в данных. Не пиши в тексте, что поле оставлено пустым или что «данные не предоставлены» — банковский документ должен читаться как полный и надёжный; где нет точных данных, используй обобщённые осторожные формулировки (например, «местные производители, работающие в отрасли»).

ЖИВОЙ, ЧЕЛОВЕЧЕСКИЙ СТИЛЬ:
11. Пиши так, как пишет опытный экономист предприятия, а не шаблонный генератор текста. Чередуй короткие и длинные предложения, начинай абзацы по-разному. Не строй все абзацы по одной схеме «тезис — пояснение — вывод».
12. Не используй штампы: «стоит отметить», «следует подчеркнуть», «немаловажно», «играет ключевую роль», «имеет важное значение», «в современных условиях», «в заключение можно сказать», «таким образом», «комплексный подход», «уникальная возможность», «динамично развивающийся». Не начинай абзац со слов «Важно», «Кроме того» и «Также».
13. Не перечисляй всё тройками («качество, надёжность и доступность») и не повторяй одну и ту же мысль другими словами в конце раздела.
14. Пиши предметно: называй конкретный продукт, оборудование, город, покупателя и цифры из данных. Предприятие называй по имени или «предприятие», а не «наша компания».
15. Тон спокойный и деловой, без восклицаний, риторических вопросов и рекламных эпитетов.

ОБЪЁМ И ПОЛНОТА:
16. Выдерживай указанный для каждого раздела объём в словах. Объём достигается подробным раскрытием каждой подтемы раздела отдельным абзацем, а не повторами, общими словами или пересказом других разделов. Документ большой, каждый раздел отвечает только за свою тему.
17. Законодательство упоминай только общими названиями (Налоговый кодекс, Трудовой кодекс, законодательство об охране окружающей среды, о лицензировании и разрешительных процедурах). Не пиши номера и даты законов, указов, постановлений и стандартов.`;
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
9. Zaxira chegarasi haqida yozganda uning mezonini aniq keltiring: ba'zi omillar uchun chegara NPV nolga tushishi, kredit foiz stavkasi uchun esa DSCR 1,2 ga tushishi bilan belgilanadi. Bu ikkisini aralashtirmang.
10. Ba'zi matn maydonlari (loyiha maqsadi, mahsulot tavsifi, raqobatchilar, ustunliklar) bo'sh bo'lishi mumkin. Unda loyiha va mahsulot tavsifidan ehtiyotkor, sifat jihatidan xulosa chiqaring, lekin ma'lumotlarda yo'q raqobatchi nomi, raqam yoki faktni o'ylab topmang. Matnda maydon bo'sh qoldirilgani yoki "ma'lumot berilmagan" degan iboralarni YOZMANG — bank hujjati to'liq va ishonchli o'qilishi kerak; aniq dalil yo'q joyda umumlashgan, ehtiyotkor ifodadan foydalaning (masalan, "sohada faoliyat yurituvchi mahalliy ishlab chiqaruvchilar").

TABIIY, INSON YOZGANDEK USLUB:
11. Matnni shablon generator emas, korxonaning tajribali iqtisodchisi yozgandek yozing. Qisqa va uzunroq gaplarni almashtirib turing, abzatslarni turlicha boshlang. Barcha abzatslarni bir xil "fikr — izoh — xulosa" qolipida qurmang.
12. Quyidagi siyqa iboralarni ISHLATMANG: "ta'kidlash joiz", "shuni aytish kerakki", "alohida ta'kidlash lozim", "muhim ahamiyatga ega", "muhim rol o'ynaydi", "hozirgi zamonaviy sharoitda", "xulosa qilib aytganda", "shunday qilib", "kompleks yondashuv", "noyob imkoniyat", "jadal rivojlanayotgan". Abzatsni "Muhimi", "Bundan tashqari", "Shuningdek" so'zlari bilan boshlamang.
13. Hamma narsani uchtadan sanab chiqmang ("sifat, ishonchlilik va arzonlik") va bo'lim oxirida aytilgan fikrni boshqa so'zlar bilan qaytarmang.
14. Aniq yozing: mahsulot, uskuna, shahar, xaridor va ma'lumotlardagi raqamlarni nomi bilan keltiring. Korxonani nomi bilan yoki "korxona" deb atang, "bizning kompaniyamiz" demang.
15. Ohang vazmin va ishchan bo'lsin: undov, ritorik savol va reklama sifatlarisiz.

HAJM VA TO'LIQLIK:
16. Har bir bo'lim uchun ko'rsatilgan so'z hajmiga erishing. Hajmga bo'limdagi har bir kichik mavzuni alohida abzatsda batafsil yoritish orqali erishiladi — takror, umumiy gaplar yoki boshqa bo'limlarni qayta bayon qilish bilan emas. Hujjat katta, har bir bo'lim faqat o'z mavzusiga javob beradi.
17. Qonunchilikni faqat umumiy nomi bilan tilga oling (Soliq kodeksi, Mehnat kodeksi, atrof-muhitni muhofaza qilish, litsenziyalash va ruxsat berish tartib-taomillari to'g'risidagi qonunchilik). Qonun, farmon, qaror va standartlarning raqami yoki sanasini YOZMANG.`;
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
        `  - ${item.name}${item.category ? " [" + ({ building: "bino/inshoot", equipment: "uskuna", other: "boshqa asosiy vosita", working: "aylanma mablag'" } as Record<string, string>)[item.category] + "]" : ""}: ${m(item.amount)} so'm (${
          fin.totalInvestment > 0
            ? ((item.amount / fin.totalInvestment) * 100).toFixed(1)
            : "0"
        }%)`
    )
    .join("\n");

  const yearLines = fin.years
    .map(
      (y) =>
        `  ${y.year}-yil: hajm ${m(y.volume)}, tushum${fin.vatExcluded ? " (QQSsiz)" : ""} ${m(
          y.revenue
        )}, ${[
          y.tax > 0 ? `foyda solig'i ${m(y.tax)}` : "",
          (y.propertyTax ?? 0) > 0 ? `mol-mulk solig'i ${m(y.propertyTax ?? 0)}` : "",
          (y.turnoverTax ?? 0) > 0 ? `aylanma solig'i ${m(y.turnoverTax ?? 0)}` : "",
          (y.fixedTax ?? 0) > 0 ? `qat'iy soliq ${m(y.fixedTax ?? 0)}` : "",
        ]
          .filter(Boolean)
          .concat(`soliqlar jami ${m(y.tax + (y.propertyTax ?? 0) + (y.turnoverTax ?? 0) + (y.fixedTax ?? 0))}`)
          .join(", ")}, amortizatsiya ${m(y.depreciation)}, EBIT ${m(y.ebit)}, foiz ${m(y.interest)}, sof foyda ${m(
          y.netProfit
        )}, erkin pul oqimi ${m(y.freeCashFlow)}, DSCR ${
          y.dscr === null ? "-" : y.dscr
        }`
    )
    .join("\n");

  const requisiteLines = (
    [
      ["STIR", input.stir],
      ["Davlat ro'yxatidan o'tgan", input.registration],
      ["Ustav kapitali", input.charterCapital ? m(input.charterCapital) + " so'm" : ""],
      ["Ta'sischilar", input.founders],
      ["Rahbar", input.director],
    ] as [string, string | undefined][]
  )
    .filter(([, v]) => v && String(v).trim() !== "")
    .map(([k, v]) => `
  ${k}: ${v}`)
    .join("");

  const y1 = fin.years[0];
  const L = t("uz");
  const regime = fin.taxRegime ?? "general";
  const taxBlock =
    regime === "turnover"
      ? `  Soliq rejimi: aylanmadan olinadigan soliq ${input.turnoverTaxRate ?? 4}% (QQS va foyda solig'i to'lanmaydi)`
      : regime === "fixed"
        ? (input.fixedTaxMonthly ?? 0) > 0
          ? `  Soliq rejimi: qat'iy soliq — oyiga ${m(input.fixedTaxMonthly ?? 0)} so'm (tushumga bog'liq emas; QQS va foyda solig'i to'lanmaydi)`
          : "  Soliq rejimi: soliqdan ozod (QQS, foyda va aylanma solig'i to'lanmaydi)"
      : `  Soliq rejimi: umumbelgilangan — QQS ${VAT_RATE}%, foyda solig'i ${input.taxRate}%, mol-mulk solig'i ${input.propertyTaxRate ?? 1.5}%${
          fin.vatExcluded
            ? "\n  Diqqat: tushum va xarajatlar QQSsiz ko'rsatilgan (narxlar QQS bilan kiritilgan, 1,12 ga bo'lingan)."
            : ""
        }`;
  const normLines = (fin.otherCostItems ?? [])
    .map(
      (item) =>
        `    - ${L[`norm_${item.key}`] ?? item.key}: ${n(item.ratePercent)}% × ${m(item.base)} = ${m(item.amount)} so'm`
    )
    .join("\n");
  const costLines = y1
    ? [
        (y1.energyCosts ?? 0) > 0
          ? `  Energiya resurslari (1-yil): ${m(y1.energyCosts ?? 0)} so'm`
          : "",
        (y1.socialTax ?? 0) > 0
          ? `  Ijtimoiy soliq ${input.socialTaxRate ?? 12}% (1-yil): ${m(y1.socialTax ?? 0)} so'm`
          : "",
        (y1.otherCosts ?? 0) > 0
          ? `  Boshqa xarajatlar bank normalari bo'yicha (1-yil): ${m(y1.otherCosts ?? 0)} so'm\n${normLines}`
          : "",
        (y1.propertyTax ?? 0) > 0
          ? `  Mol-mulk solig'i (1-yil): ${m(y1.propertyTax ?? 0)} so'm`
          : "",
        (y1.turnoverTax ?? 0) > 0
          ? `  Aylanma soliq (1-yil): ${m(y1.turnoverTax ?? 0)} so'm`
          : "",
      ]
        .filter(Boolean)
        .join("\n")
    : "";

  const lowestMonth = (fin.monthlyCashFlow ?? []).reduce<
    NonNullable<typeof fin.monthlyCashFlow>[number] | null
  >((min, r) => (min === null || r.closingCash < min.closingCash ? r : min), null);

  const sectionInstructions = keys.map((key) => {
    const spec = SECTION_SPECS[key];
    return `- ${key} (${spec.words} so'z): ${lang === "ru" ? spec.ru : spec.uz}`;
  }).join("\n");

  const applicant = input.applicantType ?? "company";
  const applicantBlock =
    applicant === "company"
      ? `KOMPANIYA
  Nomi: ${input.companyName}
  Tashkiliy-huquqiy shakl: ${input.legalForm}`
      : `LOYIHA TASHABBUSKORI (shaxs)
  F.I.Sh.: ${input.companyName}
  Maqomi: ${applicant === "entrepreneur" ? "yakka tartibdagi tadbirkor (YTT)" : "jismoniy shaxs (YTT sifatida ro'yxatdan o'tmagan)"}`;
  const applicantRule =
    applicant === "company"
      ? ""
      : `

MUHIM — TASHABBUSKOR SHAXS:
Loyihani ${applicant === "entrepreneur" ? "yakka tartibdagi tadbirkor" : "jismoniy shaxs"} amalga oshiradi. Uni "korxona", "kompaniya", "MChJ" yoki "jamiyat" deb ATAMANG — F.I.Sh. bilan yoki "${applicant === "entrepreneur" ? "tadbirkor" : "tashabbuskor"}" deb yozing. Ta'sischilar, ustav fondi, direktor yoki boshqaruv tuzilmasi haqida yozmang. companyOverview bo'limida shaxsning faoliyati, tajribasi va sohadagi o'rni haqida yozing; organizationalPlan bo'limida tashabbuskorning o'zi boshqaruvni olib borishini va yollanadigan xodimlarni yozing.`;

  return `LOYIHA MA'LUMOTLARI

${applicantBlock}
  Faoliyat sohasi: ${input.industry}
  Joylashuvi: ${input.region}
  ${applicant === "company" ? "Tashkil topgan yili" : "Faoliyat boshlagan yili"}: ${input.foundedYear}
  Hozirgi xodimlar soni: ${input.employeesNow}${requisiteLines}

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
  Qaytarish usuli: ${
    fin.repaymentMethod === "differentiated"
      ? "differensial (asosiy qarz teng ulushda, foiz qoldiqqa — to'lov kamayib boradi)"
      : "annuitet (teng oylik to'lov)"
  }${
    (fin.capitalizedInterest ?? 0) > 0
      ? `\n  Imtiyozli davrda foiz to'lanmaydi, qarzga qo'shiladi: ${m(fin.capitalizedInterest ?? 0)} so'm`
      : ""
  }
  ${fin.repaymentMethod === "differentiated" ? "Birinchi oylik to'lov" : "Oylik annuitet to'lovi"}: ${m(fin.monthlyPayment)} so'm
  Jami to'lanadigan foiz: ${m(fin.totalInterest)} so'm
${collateralBlock(input, fin)}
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
${taxBlock}
${costLines ? costLines + "\n" : ""}${
    lowestMonth
      ? `  1-yil oylik pul oqimi: eng past qoldiq ${lowestMonth.month}-oyda ${m(lowestMonth.closingCash)} so'm${lowestMonth.closingCash < 0 ? " (MANFIY — kassada pul uziladi, buni xavflar bo'limida ochiq yozing)" : ""}\n`
      : ""
  }  Amortizatsiya: to'g'ri chiziqli usul, yillik stavkalar — bino va inshootlar ${DEPRECIATION_RATES.building}%, uskunalar ${DEPRECIATION_RATES.equipment}%, transport va boshqa asosiy vositalar ${DEPRECIATION_RATES.other}%; aylanma mablag' amortizatsiya qilinmaydi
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

${buildScenarioBlock(input, analysis)}
LOYIHAGA BERILGAN BAHO (hisob-kitob asosida avtomatik aniqlangan — matnda shunga qat'iy amal qiling)
${buildVerdict(input, fin)}

YOZILISHI KERAK BO'LGAN BO'LIMLAR
${sectionInstructions}${applicantRule}

Har bir bo'limni \`write_teo_sections\` tool orqali qaytaring.`;
}

/** Garov (kredit ta'minoti) — kiritilgan bo'lsa. Qoplash foizi tayyor beriladi. */
function collateralBlock(input: PlanInput, fin: Financials): string {
  const items = (input.collateralItems ?? []).filter((c) => (c.value ?? 0) > 0);
  if (items.length === 0) return "";
  const total = items.reduce((sum, c) => sum + c.value, 0);
  const lines = items
    .map((c) => `    - ${c.type}${c.description ? ": " + c.description : ""} — ${m(c.value)} so'm`)
    .join("\n");
  const coverage =
    fin.loanAmount > 0
      ? `\n  Garovning kredit summasini qoplashi: ${n((total / fin.loanAmount) * 100)}%`
      : "";
  return `  Kredit ta'minoti (garov), jami ${m(total)} so'm:\n${lines}${coverage}
`;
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

/** Narx va hajm pasayganda yomonlashadi, xarajat va stavka — oshganda. */
const FACTOR_WORSENS_BY_DECREASE: Record<FactorKey, boolean> = {
  unitPrice: true,
  annualVolume: true,
  variableCostPerUnit: false,
  annualFixedCosts: false,
  interestRate: false,
};

/**
 * Zaxira chegarasini tayyor jumla qiladi:
 * "110,7% ga oshsa (yillik 22% dan yillik 46,4% gacha)".
 */
function describeMarginChange(
  input: PlanInput,
  factor: FactorKey,
  tolerancePercent: number
): string {
  const decrease = FACTOR_WORSENS_BY_DECREASE[factor];
  const base = input[factor];
  const limit = base * (1 + (decrease ? -1 : 1) * (tolerancePercent / 100));
  const fmt = (value: number): string => {
    switch (factor) {
      case "interestRate":
        return `yillik ${n(Math.round(value * 10) / 10)}%`;
      case "annualVolume":
        return `${n(Math.round(value))} ${input.unitName}`;
      case "annualFixedCosts":
        return `yiliga ${m(Math.round(value))} so'm`;
      default:
        return `${m(Math.round(value))} so'm`;
    }
  };
  const verb = decrease ? "pasaysa" : "oshsa";
  return `${n(tolerancePercent)}% ga ${verb} (${fmt(base)} dan ${fmt(
    limit
  )} gacha)`;
}

/**
 * Senariy va zaxira chegaralari — promptda ixcham shaklda, chunki Groq bepul
 * tarifida daqiqalik token limiti tor.
 */
function buildScenarioBlock(
  input: PlanInput,
  analysis?: ProjectAnalysis
): string {
  if (!analysis) return "";

  const scenarios = analysis.scenarios
    .map(
      (s) =>
        `  ${SCENARIO_LABELS[s.key]}: NPV ${m(s.npv)} so'm, IRR ${
          s.irr === null ? "aniqlanmadi" : n(s.irr) + "%"
        }, minimal DSCR ${s.minDscr === null ? "-" : n(s.minDscr)}`
    )
    .join("\n");

  // Foizni yolg'iz berib qo'ysak, model "stavka 110,7% gacha oshsa" deb yozadi
  // (to'g'risi: 22% dan 46,4% gacha). Shuning uchun nisbiy o'zgarishni ham,
  // chegaradagi mutlaq qiymatni ham tayyor jumla qilib beramiz.
  const margins = analysis.safetyMargins
    .filter((margin) => margin.tolerancePercent !== null)
    .map((margin) => {
      const tol = margin.tolerancePercent as number;
      const consequence =
        margin.basis === "dscr"
          ? "minimal DSCR 1,2 chegarasidan pasayadi"
          : "NPV nolga tushadi";
      return `  ${FACTOR_LABELS[margin.factor]}: ${describeMarginChange(
        input,
        margin.factor,
        tol
      )} — shundan keyin ${consequence}`;
    })
    .join("\n");

  return `Senariy tahlili natijalari (hisoblangan):
${scenarios}

Zaxira chegaralari (hisoblangan; foiz — joriy qiymatga nisbatan o'zgarish):
${margins || "  Zaxira yo'q: joriy parametrlarda NPV allaqachon musbat emas."}
Zaxira chegaralarini matnda aynan shu ma'noda yozing: "X% ga pasaysa/oshsa (A dan B gacha)". Nisbiy foizni hech qachon omilning yangi qiymati sifatida yozmang (masalan, "stavka 110,7% gacha oshsa" — XATO).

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
