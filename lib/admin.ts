import { notFound, redirect } from "next/navigation";
import { currentAdmin, currentUser, type User } from "./auth";
import { listKeys, readRecord } from "./db";

/** Sahifalar uchun: kod kiritilmagan bo'lsa — kod sahifasiga, begonaga — 404. */
export async function requireAdmin(): Promise<User> {
  const admin = await currentAdmin();
  if (admin) return admin;
  const user = await currentUser();
  if (!user) redirect("/kirish?next=/admin");
  if (!user.admin) notFound();
  redirect("/admin/kod");
}

export async function allUsers(): Promise<User[]> {
  const users = await Promise.all(
    (await listKeys("users")).map((key) => readRecord<User>("users", key))
  );
  return users
    .filter((user): user is User => Boolean(user))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** Toshkent vaqti bo'yicha "2026-12-15". */
export const day = (date: Date | string) =>
  new Date(date).toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" });

/** Oxirgi `count` kun, eskisidan bugungacha. */
export const lastDays = (count: number) =>
  Array.from({ length: count }, (_, i) => day(new Date(Date.now() - (count - 1 - i) * 86_400_000)));

/** "2026-12" dan oldingi oy. */
export function monthBefore(month: string): string {
  const [year, number] = month.split("-").map(Number);
  return number === 1 ? `${year - 1}-12` : `${year}-${String(number - 1).padStart(2, "0")}`;
}

export const shortDate = (iso: string, time = false) =>
  new Date(iso).toLocaleString("ru-RU", {
    timeZone: "Asia/Tashkent",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    ...(time ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
