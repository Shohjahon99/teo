"use client";

import { useState } from "react";
import { formatMoney } from "@/lib/labels";

export interface DayValue {
  /** "15.12" */
  day: string;
  value: number;
}

/** Eng katta qiymatdan yuqoridagi "chiroyli" chegara. */
function ceiling(max: number): number {
  const power = 10 ** Math.floor(Math.log10(Math.max(max, 1)));
  return Math.max(2, [1, 2, 4, 6, 8, 10].map((n) => n * power).find((n) => n >= max) ?? max);
}

const short = (value: number) =>
  value >= 1_000_000
    ? `${String(value / 1_000_000).replace(".", ",")} mln`
    : value >= 1000
      ? `${String(value / 1000).replace(".", ",")} ming`
      : String(value);

/** Kunlar bo'yicha ustunli grafik. */
export default function DayChart({ label, unit, data }: { label: string; unit: string; data: DayValue[] }) {
  const [active, setActive] = useState<number | null>(null);
  const top = ceiling(Math.max(...data.map((item) => item.value)));
  const shown = active === null ? null : data[active];
  return (
    <div className="px-5 pb-5 pt-4">
      <div className="flex">
        <div className="relative h-40 w-14 shrink-0 text-right text-[0.6875rem] text-muted" aria-hidden="true">
          {[top, top / 2, 0].map((tick) => (
            <span key={tick} className="absolute right-2 translate-y-1/2 whitespace-nowrap" style={{ bottom: `${(tick / top) * 100}%` }}>
              {short(tick)}
            </span>
          ))}
        </div>
        <div className="relative h-40 min-w-0 flex-1" aria-hidden="true" onPointerLeave={() => setActive(null)}>
          {[0, 50, 100].map((line) => (
            <span
              key={line}
              className={`absolute inset-x-0 border-t ${line ? "border-line/70" : "border-slate-300"}`}
              style={{ bottom: `${line}%` }}
            />
          ))}
          <div className="absolute inset-0 flex">
            {data.map((item, i) => (
              <div
                key={item.day}
                className="flex h-full flex-1 items-end justify-center px-px"
                onPointerEnter={() => setActive(i)}
                onPointerDown={() => setActive(i)}
              >
                <span
                  className={`w-full max-w-5 rounded-t bg-brand transition-opacity ${
                    active !== null && active !== i ? "opacity-40" : ""
                  }`}
                  style={{ height: `${(item.value / top) * 100}%`, minHeight: item.value ? 2 : 0 }}
                />
              </div>
            ))}
          </div>
          {shown && active !== null ? (
            <div
              className="pointer-events-none absolute -top-2 z-10 whitespace-nowrap rounded-lg border border-line bg-white px-3 py-1.5 text-xs shadow-md"
              style={
                active < data.length / 2
                  ? { left: `${((active + 1) / data.length) * 100}%` }
                  : { right: `${((data.length - active) / data.length) * 100}%` }
              }
            >
              <b className="text-sm">{formatMoney(shown.value)} {unit}</b>
              <br />
              <span className="text-muted">{shown.day}</span>
            </div>
          ) : null}
        </div>
      </div>
      <div className="ml-14 mt-2 flex justify-between text-[0.6875rem] text-muted" aria-hidden="true">
        <span>{data[0].day}</span>
        <span>{data[Math.floor(data.length / 2)].day}</span>
        <span>Bugun</span>
      </div>
      <table className="sr-only">
        <caption>{label}</caption>
        <tbody>
          {data.filter((item) => item.value).map((item) => (
            <tr key={item.day}>
              <th scope="row">{item.day}</th>
              <td>{formatMoney(item.value)} {unit}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
