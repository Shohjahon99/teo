import { connection } from "next/server";
import { prices } from "@/lib/settings";

/** Bosh sahifadagi qisqa yozuv: bonus admin paneldan o'chirilsa, o'zgaradi. */
export default async function BonusNote() {
  await connection();
  return (await prices()).bonus ? "Birinchi biznes-reja bepul" : "Hisob-kitob bepul";
}
