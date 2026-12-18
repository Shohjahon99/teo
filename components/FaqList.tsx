import { FAQ } from "@/lib/site";

export default function FaqList() {
  return (
    <div className="divide-y divide-line border-y border-line">
      {FAQ.map((item) => (
        <details key={item.q} className="group py-4">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
            {item.q}
            <span aria-hidden className="text-brand transition-transform group-open:rotate-45">
              +
            </span>
          </summary>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">{item.a}</p>
        </details>
      ))}
    </div>
  );
}
