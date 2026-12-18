// Parolni unutgan mijozga vaqtinchalik parol: node scripts/reset-password.mjs 998901234567
// Avval mijozni o'zi ekaniga ishonch hosil qiling (shu raqamiga qo'ng'iroq qilib).
import { randomBytes, scryptSync } from "node:crypto";
import { readFileSync, renameSync, writeFileSync } from "node:fs";

const phone = (process.argv[2] ?? "").replace(/\D/g, "");
if (!/^998\d{9}$/.test(phone)) {
  console.error("Raqamni to'liq yozing: 998901234567");
  process.exit(1);
}
const file = `data/users/${phone}.json`;
const user = JSON.parse(readFileSync(file, "utf8"));
const password = randomBytes(6).toString("hex");
const salt = randomBytes(16).toString("hex");
user.password = `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
user.version += 1;
writeFileSync(`${file}.tmp`, JSON.stringify(user, null, 2), { mode: 0o600 });
renameSync(`${file}.tmp`, file);
console.log(`Yangi parol: ${password}`);
