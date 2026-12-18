"use client";

import AuthForm from "./AuthForm";

/** Kirgandan keyin to'liq yuklash: sarlavhadagi holat ham yangilanadi. */
export default function AuthRedirect({ next }: { next: string }) {
  return <AuthForm onSuccess={() => window.location.assign(next)} />;
}
