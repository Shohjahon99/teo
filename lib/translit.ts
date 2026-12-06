/**
 * O'zbek lotin yozuvidan kirill yozuviga o'girish (qoidalar asosida).
 *
 * AI matnni lotinda yozadi, hujjat kirillda kerak bo'lsa shu funksiya o'giradi —
 * raqamlar va hisob-kitob o'zgarmaydi. Qo'shtirnoq ichidagi nomlar («IT CENTER»),
 * havolalar va xalqaro qisqartmalar (NPV, IRR, DSCR) lotinda qoladi.
 * Qo'shtirnoqdagi oddiy so'zli nomlar o'giriladi.
 */

const SINGLE: Record<string, string> = {
  a: "а", b: "б", d: "д", e: "е", f: "ф", g: "г", h: "ҳ", i: "и", j: "ж",
  k: "к", l: "л", m: "м", n: "н", o: "о", p: "п", q: "қ", r: "р", s: "с",
  t: "т", u: "у", v: "в", x: "х", y: "й", z: "з", c: "с", w: "в",
};

const DIGRAPH: Record<string, string> = {
  sh: "ш", ch: "ч", yo: "ё", yu: "ю", ya: "я", ye: "е",
};

const APOSTROPHES = "'ʻʼ‘’`";
const VOWELS = "aeiou";

// O'zgarmasdan qoladigan qisqartmalar.
const PROTECTED = new Set(["NPV", "IRR", "DSCR", "PI", "EBIT", "ERP", "IT", "CRM", "GPS"]);

// Ruschadan o'zlashgan, qoida bilan to'g'ri chiqmaydigan so'zlar (to'liq so'z).
const EXACT: Record<string, string> = {
  yanvar: "январь", fevral: "февраль", aprel: "апрель", iyun: "июнь", iyul: "июль",
  sentyabr: "сентябрь", oktyabr: "октябрь", noyabr: "ноябрь", dekabr: "декабрь",
  avtomobil: "автомобиль", dvigatel: "двигатель", mebel: "мебель", model: "модель",
  rubl: "рубль", ytt: "ятт", differensial: "дифференциал", potensial: "потенциал", sement: "цемент", sentner: "центнер",
};

// So'z boshi (qo'shimchalar bilan ham): "sexi", "sexda" → "цехи", "цехда".
const PREFIX: [string, string][] = [
  ["tsex", "цех"],
  ["sex", "цех"],
  ["sement", "цемент"],
];

function convertWord(word: string): string {
  if (PROTECTED.has(word)) return word;
  const lower = word.toLowerCase();
  const allCaps = word.length > 1 && word === word.toUpperCase();

  const exact = EXACT[lower];
  if (exact) return applyCase(exact, word, allCaps);

  let out = "";
  let i = 0;
  for (const [from, to] of PREFIX) {
    if (lower.startsWith(from)) {
      out = applyCase(to, word.slice(0, from.length), allCaps);
      i = from.length;
      break;
    }
  }

  while (i < word.length) {
    const ch = lower[i];
    const next = lower[i + 1] ?? "";
    const srcUpper = word[i] !== lower[i];
    let piece: string;
    let step = 1;

    if ((ch === "o" || ch === "g") && APOSTROPHES.includes(next) && next !== "") {
      piece = ch === "o" ? "ў" : "ғ";
      step = 2;
    } else if (APOSTROPHES.includes(ch)) {
      // Tutuq belgisi (ma'lumot → маълумот); so'z boshi/oxiridagisi o'zgarmaydi.
      piece = i > 0 && i < word.length - 1 ? "ъ" : word[i];
    } else if (ch === "t" && next === "s" && /^(iy|io|ia|ie|en)/.test(lower.slice(i + 2))) {
      piece = "ц"; // investitsiya → инвестиция, litsenziya → лицензия
      step = 2;
    } else if (DIGRAPH[ch + next] && !(next === "o" && APOSTROPHES.includes(lower[i + 2] ?? "x"))) {
      piece = DIGRAPH[ch + next];
      step = 2;
    } else if (ch === "e") {
      // So'z boshida yoki unlidan keyin — "э" (elektr → электр, poeziya → поэзия).
      const prev = lower[i - 1] ?? "";
      piece = i === 0 || VOWELS.includes(prev) ? "э" : "е";
    } else {
      piece = SINGLE[ch] ?? word[i];
    }

    out += srcUpper || allCaps ? piece.toUpperCase() : piece;
    i += step;
  }
  return out;
}

function applyCase(target: string, source: string, allCaps: boolean): string {
  if (allCaps) return target.toUpperCase();
  if (source[0] && source[0] !== source[0].toLowerCase()) {
    return target.charAt(0).toUpperCase() + target.slice(1);
  }
  return target;
}

// Qo'shtirnoq ichidagi nomlar, havolalar, e-pochta — o'girilmaydi.
const KEEP = /(«[^»]*»|"[^"\n]*"|“[^”]*”|https?:\/\/\S+|\S+@\S+\.\S+)/;

const WORD = /[A-Za-z]+(?:['ʻʼ‘’`][A-Za-z]+)*(?:(?<=[oOgG])['ʻʼ‘’`](?![A-Za-z]))?/g;

export function latinToCyrillic(text: string): string {
  if (!text) return text;
  return text
    .split(KEEP)
    .map((part, idx) => {
      // Qo'shtirnoq ichida faqat bosh harfli brend nomlari («OSON ERP») lotinda
      // qoladi; oddiy so'zli nomlar («Quritilgan meva sexi») o'giriladi.
      const keep =
        idx % 2 === 1 && (/^(https?:|S+@)/.test(part) || !/[a-z]/.test(part));
      return keep ? part : part.replace(WORD, convertWord);
    })
    .join("");
}
