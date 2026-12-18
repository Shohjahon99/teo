// Admin huquqi: node scripts/make-admin.mjs 998901234567 (olib tashlash: oxiriga "off")
// Admin barcha mijozlar, hujjatlar va to'lovlarni ko'radi. Kirish uchun TELEGRAM_CHAT_ID ga kod boradi.
import { readFileSync, renameSync, writeFileSync } from "node:fs";

const phone = (process.argv[2] ?? "").replace(/\D/g, "");
if (!/^998\d{9}$/.test(phone)) {
  console.error("Raqamni to'liq yozing: 998901234567");
  process.exit(1);
}
const file = `data/users/${phone}.json`;
const user = JSON.parse(readFileSync(file, "utf8"));
user.admin = process.argv[3] !== "off";
writeFileSync(`${file}.tmp`, JSON.stringify(user, null, 2), { mode: 0o600 });
renameSync(`${file}.tmp`, file);
console.log(`Admin huquqi ${user.admin ? "berildi" : "olib tashlandi"}`);
