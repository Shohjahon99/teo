# TEO Generator

O'zbekiston banklari talab qiladigan **biznes-reja va texnik-iqtisodiy asoslash (TEO)** hujjatlarini AI yordamida tayyorlaydigan veb-platforma.

Foydalanuvchi forma to'ldiradi → moliyaviy ko'rsatkichlar aniq formulalar bilan hisoblanadi → Claude AI shu raqamlar asosida hujjat matnini yozadi → Word yoki PDF yuklab olinadi.

## Asosiy tamoyil

**Raqamlarni AI hisoblamaydi.** NPV, IRR, qoplanish muddati, DSCR, zararsizlik nuqtasi, annuitet kredit jadvali — barchasi [`lib/finance.ts`](lib/finance.ts) ichidagi matematik formulalar bilan hisoblanadi. AI'ga bu raqamlar tayyor holda beriladi va u faqat matn yozadi. Bank hujjatida raqam xato bo'lmasligi uchun shunday qilingan.

**Loyihaga bahoni ham AI bermaydi.** NPV, IRR, PI va DSCR qiymatlari asosida kod avtomatik xulosa chiqaradi va uni promptga majburiy ko'rsatma sifatida qo'shadi. Shu sababli ko'rsatkichlar yomon bo'lsa, hujjat buni yashirmaydi va "loyiha maqbul" deb yozmaydi — aksincha, qaysi parametrlarni o'zgartirish kerakligini ko'rsatadi.

> **Eslatma:** AI yozgan matnni bankka topshirishdan oldin o'qib chiqing. Jadvallar va ko'rsatkichlar ishonchli, lekin matnda ba'zan mantiqiy noaniqlik uchrashi mumkin (ayniqsa Groq'ning bepul modelida).

## Ishga tushirish

### 1. Paketlarni o'rnatish

```bash
npm install
```

### 2. API kalitni sozlash

`.env.local.example` faylini `.env.local` nomi bilan nusxalang:

```bash
cp .env.local.example .env.local
```

Platforma ikkita AI provayderini qo'llab-quvvatlaydi — birini tanlang:

| | Groq (hozirgi) | Anthropic (Claude) |
| --- | --- | --- |
| Kalit | `GROQ_API_KEY` | `ANTHROPIC_API_KEY` |
| Olish | [console.groq.com/keys](https://console.groq.com/keys) | [console.anthropic.com](https://console.anthropic.com/settings/keys) |
| Standart model | `openai/gpt-oss-120b` | `claude-sonnet-5` |
| Tezlik | ~10 soniya | ~60–90 soniya |
| Narx | bepul tarif bor | pullik |
| Matn sifati | yaxshi, lekin ba'zan mantiqiy xato qiladi | yuqoriroq |

Qaysi provayder ishlashi `AI_PROVIDER` bilan belgilanadi. U bo'sh bo'lsa, `GROQ_API_KEY` mavjud bo'lsa Groq, aks holda Anthropic tanlanadi.

Kalitsiz ham sayt ochiladi va hisob-kitoblar ishlaydi, lekin hujjat generatsiya qilishda tushunarli xato xabari chiqadi.

> **Groq bepul tarifi haqida:** daqiqasiga 8000 token limiti bor va u **prompt bilan so'ralgan javob hajmi yig'indisini** hisoblaydi. Bitta to'liq hujjat bundan oshib ketadi, shuning uchun tizim hujjatni avtomatik ravishda bir necha partiyaga bo'lib yozadi va limit tiklanishini kutadi — natijada **~1–2 daqiqa** vaqt ketadi.
>
> `GROQ_TPM_BUDGET` ni oshirsangiz (pullik tarifda), partiyalar soni o'z-o'zidan kamayadi va hujjat bitta so'rovda ~10 soniyada tayyor bo'ladi. Ko'p foydalanuvchi uchun Groq Dev Tier yoki Claude'ga o'tish kerak bo'ladi.

### 3. Serverni ishga tushirish

```bash
npm run dev
```

http://localhost:3000 manzilini oching.

## Tuzilishi

| Fayl | Vazifasi |
| --- | --- |
| [`lib/finance.ts`](lib/finance.ts) | Barcha moliyaviy hisob-kitoblar: annuitet jadvali, P&L prognozi, NPV, IRR, DSCR, break-even |
| [`lib/analysis.ts`](lib/analysis.ts) | Senariylar (pessimistik/realistik/optimistik), sezgirlik tahlili va zaxira chegaralari |
| [`lib/bank-rules.ts`](lib/bank-rules.ts) | Bank talablariga moslik tekshiruvi: o'z mablag'i ulushi, DSCR, garov qoplamasi va boshqalar |
| [`lib/prompt.ts`](lib/prompt.ts) | AI uchun system prompt va hujjat bo'limlari tuzilishi |
| [`lib/ai.ts`](lib/ai.ts) | AI chaqiruvi: Groq va Claude provayderlari, tool-calling orqali qat'iy JSON struktura, limitga urilganda qayta urinish, markdown/formulalarni tozalash |
| [`lib/document.ts`](lib/document.ts) | Hujjatning yagona blok modeli — preview, Word va PDF shundan render qiladi |
| [`lib/docx-builder.ts`](lib/docx-builder.ts) | Word (.docx) generatsiyasi |
| [`lib/pdf-builder.tsx`](lib/pdf-builder.tsx) | PDF generatsiyasi |
| [`lib/validate.ts`](lib/validate.ts) | Kiruvchi ma'lumotlarni tekshirish va tozalash |
| [`lib/store.ts`](lib/store.ts) | Tayyor hujjatlarni `data/plans/` papkasiga saqlash |
| [`components/Wizard.tsx`](components/Wizard.tsx) | 6 bosqichli forma va jonli hisob-kitob paneli |

## Hujjat tarkibi

Loyiha pasporti · Kompaniya haqida · Loyiha tavsifi · Mahsulot tavsifi · Bozor tahlili · Marketing rejasi · Ishlab chiqarish rejasi · Tashkiliy reja · Investitsiya rejasi · Moliyaviy reja · Samaradorlik ko'rsatkichlari · **Senariy va sezgirlik tahlili** · Xavflar tahlili · Xulosa

Hujjat o'zbek yoki rus tilida tayyorlanadi (formada tanlanadi).

## Bank talablariga moslik tekshiruvi

Forma to'ldirilayotganda yon panelda, hujjat tayyor bo'lgach esa uning sahifasida avtomatik tekshiruv ko'rsatiladi: o'z mablag'i ulushi, minimal DSCR, NPV va IRR darajasi, qoplanish muddati, garov qoplamasi va moliyalashtirish balansi.

Bu tekshiruv **hujjatga kiritilmaydi** — u faqat foydalanuvchi uchun maslahat. Chegaralar [`lib/bank-rules.ts`](lib/bank-rules.ts) ichidagi `THRESHOLDS` da ochiq ko'rsatilgan va har bir bank talabiga moslab o'zgartirilishi mumkin.

## Ma'lumotlar saqlanishi

Har bir tayyor hujjat `data/plans/<id>.json` fayliga yoziladi va `/plan/<id>` havolasi orqali ochiladi. Ro'yxatdan o'tish talab qilinmaydi — foydalanuvchi havolani saqlab qo'ysa yetarli.

Ishlab chiqarishga (production) chiqarishda bu papka o'rniga doimiy ma'lumotlar bazasiga o'tish tavsiya etiladi, chunki serversiz hostinglarda (Vercel) fayl tizimi vaqtinchalik bo'ladi.

## Keyingi bosqichlar uchun g'oyalar

- Foydalanuvchi hisoblari va hujjatlar tarixi
- Tayyor hujjatni sahifada tahrirlash va qayta eksport qilish
- Soha bo'yicha shablonlar (qishloq xo'jaligi, ishlab chiqarish, xizmat ko'rsatish)
- Senariy tahlili (optimistik / realistik / pessimistik)
- Konkret bank talablari bo'yicha moslashtirilgan formatlar
