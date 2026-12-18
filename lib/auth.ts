import { createHash, randomBytes, randomInt, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies, headers } from "next/headers";
import { deleteRecord, readRecord, withLock, writeRecord } from "./db";

const COOKIE = "teo_session";
const SESSION_DAYS = 30;
const scryptAsync = promisify(scrypt) as (p: string, s: string, n: number) => Promise<Buffer>;

export interface User {
  id: string;
  phone: string;
  name: string;
  /** "tuz:xesh" — scripts/reset-password.mjs ham shu ko'rinishda yozadi. */
  password: string;
  /** Parol tiklanganda oshadi va eski sessiyalar kuchini yo'qotadi. */
  version: number;
  createdAt: string;
  termsAcceptedAt: string;
  /** Bepul (bonus) hujjat ishlatilgan. */
  freeUsed?: boolean;
  /** Admin bergan qo'shimcha bepul hujjatlar. */
  credits?: number;
  /** Mutaxassis: admin panel yoki scripts/make-expert.mjs orqali beriladi. */
  expert?: boolean;
  /** Admin: faqat serverda, scripts/make-admin.mjs orqali beriladi. */
  admin?: boolean;
  blocked?: boolean;
  plans: { id: string; title: string; createdAt: string }[];
}

interface Session {
  phone: string;
  version: number;
  expiresAt: number;
  /** Telegram kodi bilan tasdiqlangan admin kirishi shu vaqtgacha amal qiladi. */
  adminUntil?: number;
  code?: { hash: string; expiresAt: number; tries: number };
}

/** "+998 90 123-45-67", "901234567" → "998901234567"; noto'g'ri bo'lsa null. */
export function normalizePhone(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const digits = value.replace(/\D/g, "");
  const full = digits.length === 9 ? `998${digits}` : digits;
  return /^998\d{9}$/.test(full) ? full : null;
}

async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${(await scryptAsync(password, salt, 64)).toString("hex")}`;
}

async function passwordMatches(password: string, stored: string): Promise<boolean> {
  const [salt, hash] = stored.split(":");
  const expected = Buffer.from(hash ?? "", "hex");
  const actual = await scryptAsync(password, salt ?? "", 64);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

/** Yangi hisob; telefon band bo'lsa null. */
export async function registerUser(
  phone: string,
  name: string,
  password: string
): Promise<User | null> {
  return withLock(`user:${phone}`, async () => {
    if (await readRecord<User>("users", phone)) return null;
    const now = new Date().toISOString();
    const user: User = {
      id: randomUUID(),
      phone,
      name,
      password: await hashPassword(password),
      version: 1,
      createdAt: now,
      termsAcceptedAt: now,
      plans: [],
    };
    await writeRecord("users", phone, user);
    return user;
  });
}

export async function checkLogin(phone: string, password: string): Promise<User | null> {
  const user = await readRecord<User>("users", phone);
  return user && (await passwordMatches(password, user.password)) ? user : null;
}

/** Cookie'da tasodifiy token, diskda esa faqat uning xeshi turadi. */
const sessionKey = (token: string) => createHash("sha256").update(token).digest("hex");

export async function startSession(user: User): Promise<void> {
  const token = randomBytes(32).toString("hex");
  const maxAge = SESSION_DAYS * 24 * 60 * 60;
  const session: Session = {
    phone: user.phone,
    version: user.version,
    expiresAt: Date.now() + maxAge * 1000,
  };
  await writeRecord("sessions", sessionKey(token), session);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: (await headers()).get("x-forwarded-proto") === "https",
    path: "/",
    maxAge,
  });
}

export async function endSession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await deleteRecord("sessions", sessionKey(token));
  jar.delete(COOKIE);
}

async function activeSession(): Promise<{ key: string; session: Session; user: User } | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const key = sessionKey(token);
  const session = await readRecord<Session>("sessions", key);
  if (!session || session.expiresAt < Date.now()) return null;
  const user = await readRecord<User>("users", session.phone);
  return user && user.version === session.version && !user.blocked ? { key, session, user } : null;
}

export async function currentUser(): Promise<User | null> {
  return (await activeSession())?.user ?? null;
}

/** Admin faqat paroldan keyin Telegram kodini ham kiritgan bo'lsa qaytadi. */
export async function currentAdmin(): Promise<User | null> {
  const active = await activeSession();
  return active?.user.admin && (active.session.adminUntil ?? 0) > Date.now() ? active.user : null;
}

const codeHash = (key: string, code: string) =>
  createHash("sha256").update(`${key}:${code}`).digest("hex");

/** Yangi 6 xonali kod (5 daqiqa). Admin bo'lmasa null. */
export async function createAdminCode(): Promise<string | null> {
  const active = await activeSession();
  if (!active?.user.admin) return null;
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  return withLock(`session:${active.key}`, async () => {
    await writeRecord("sessions", active.key, {
      ...active.session,
      code: { hash: codeHash(active.key, code), expiresAt: Date.now() + 5 * 60_000, tries: 0 },
    });
    return code;
  });
}

/** Bitta kodga 5 ta urinish; to'g'ri bo'lsa admin kirishi 12 soatga ochiladi. */
export async function verifyAdminCode(code: string): Promise<boolean> {
  const active = await activeSession();
  if (!active?.user.admin) return false;
  return withLock(`session:${active.key}`, async () => {
    const session = await readRecord<Session>("sessions", active.key);
    if (!session?.code || session.code.expiresAt < Date.now() || session.code.tries >= 5) return false;
    const good = timingSafeEqual(
      Buffer.from(session.code.hash, "hex"),
      Buffer.from(codeHash(active.key, code), "hex")
    );
    await writeRecord("sessions", active.key, {
      ...session,
      ...(good
        ? { code: undefined, adminUntil: Date.now() + 12 * 60 * 60_000 }
        : { code: { ...session.code, tries: session.code.tries + 1 } }),
    });
    return good;
  });
}

/** Foydalanuvchi yozuvini navbat bilan o'zgartiradi; topilmasa null. */
export async function modifyUser(
  phone: string,
  change: (user: User) => User | Promise<User>
): Promise<User | null> {
  return withLock(`user:${phone}`, async () => {
    const user = await readRecord<User>("users", phone);
    if (!user) return null;
    const next = await change(user);
    await writeRecord("users", phone, next);
    return next;
  });
}

/** Vaqtinchalik parol qo'yadi va barcha eski sessiyalarni yopadi. */
export async function resetPassword(phone: string): Promise<string | null> {
  const password = randomBytes(6).toString("hex");
  const user = await modifyUser(phone, async (old) => ({
    ...old,
    password: await hashPassword(password),
    version: old.version + 1,
  }));
  return user ? password : null;
}

export type FreeKind = "bonus" | "credit";

/** Bepul hujjatni band qiladi: avval bonus, keyin admin bergani. Yo'q bo'lsa null. */
export async function claimFreePlan(phone: string, bonusOn: boolean): Promise<FreeKind | null> {
  let kind: FreeKind | null = null;
  await modifyUser(phone, (user) => {
    if (bonusOn && !user.freeUsed) {
      kind = "bonus";
      return { ...user, freeUsed: true };
    }
    if ((user.credits ?? 0) > 0) {
      kind = "credit";
      return { ...user, credits: user.credits! - 1 };
    }
    return user;
  });
  return kind;
}

/** Hujjat saqlanmay qolsa, band qilingani qaytariladi. */
export async function returnFreePlan(phone: string, kind: FreeKind): Promise<void> {
  await modifyUser(phone, (user) =>
    kind === "bonus"
      ? { ...user, freeUsed: false }
      : { ...user, credits: (user.credits ?? 0) + 1 }
  );
}

export async function addPlanToUser(
  user: User,
  plan: { id: string; title: string; createdAt: string }
): Promise<void> {
  await withLock(`user:${user.phone}`, async () => {
    const fresh = await readRecord<User>("users", user.phone);
    if (!fresh) return;
    await writeRecord("users", user.phone, { ...fresh, plans: [plan, ...fresh.plans] });
  });
}
