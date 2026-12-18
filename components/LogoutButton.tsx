"use client";

export default function LogoutButton() {
  return (
    <button
      type="button"
      className="btn-ghost"
      onClick={async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        window.location.assign("/");
      }}
    >
      Chiqish
    </button>
  );
}
