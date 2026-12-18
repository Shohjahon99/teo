// Mutaxassis huquqi: node scripts/make-expert.mjs 998901234567 (olib tashlash: oxiriga "off")
// Avval bu raqam saytda ro'yxatdan o'tgan va aynan mutaxassisniki ekaniga ishonch hosil qiling:
// u mijozlar buyurtma qilgan hujjatlarni ko'radi. Ismi tasdiq yozuvida chiqadi.
import { readFileSync, renameSync, writeFileSync } from "node:fs";

const phone = (process.argv[2] ?? "").replace(/\D/g, "");
if (!/^998\d{9}$/.test(phone)) {
  console.error("Raqamni to'liq yozing: 998901234567");
  process.exit(1);
}
const file = `data/users/${phone}.json`;
const user = JSON.parse(readFileSync(file, "utf8"));
user.expert = process.argv[3] !== "off";
writeFileSync(`${file}.tmp`, JSON.stringify(user, null, 2), { mode: 0o600 });
renameSync(`${file}.tmp`, file);
console.log(`${user.name}: mutaxassis huquqi ${user.expert ? "berildi" : "olib tashlandi"}`);
