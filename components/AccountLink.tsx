import Link from "next/link";
import { currentUser } from "@/lib/auth";

export default async function AccountLink() {
  const user = await currentUser();
  return (
    <Link href={user ? "/kabinet" : "/kirish"} className="hover:text-brand">
      {user ? "Kabinet" : "Kirish"}
    </Link>
  );
}
