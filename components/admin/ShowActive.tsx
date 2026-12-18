"use client";

import { useEffect, useRef } from "react";

/** Telefonda yon tomonga suriladigan menyuda ochiq bo'limni ko'rinadigan joyga keltiradi. */
export default function ShowActive() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const nav = ref.current?.parentElement;
    const active = nav?.querySelector<HTMLElement>("[aria-current]");
    if (nav && active) nav.scrollLeft = active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2;
  }, []);
  return <span ref={ref} hidden />;
}
