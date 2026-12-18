import AdminFrame from "@/components/admin/AdminFrame";
import { Card, Empty } from "@/components/admin/ui";
import { requireAdmin, shortDate } from "@/lib/admin";
import { lastAudit } from "@/lib/db";

export const metadata = { title: "Amallar jurnali — TEO AI", robots: { index: false } };
export const instant = false;

export default async function LogPage() {
  await requireAdmin();
  const log = await lastAudit(200);
  const groups = [...new Set(log.map((item) => shortDate(item.at)))];
  return (
    <AdminFrame title="Amallar jurnali" hint="Panelda kim, qachon, nimani o'zgartirgani. Oxirgi 200 ta yozuv, o'chirib bo'lmaydi.">
      {log.length ? null : (
        <Card><Empty icon="clock">Hali amal yo&apos;q.</Empty></Card>
      )}
      {groups.map((date) => (
        <Card key={date} title={date} className="mb-4">
          <ul className="mt-3 divide-y divide-line border-t border-line text-sm">
            {log
              .filter((item) => shortDate(item.at) === date)
              .map((item, i) => (
                <li key={i} className="flex gap-4 px-5 py-3">
                  <time dateTime={item.at} className="w-11 shrink-0 tabular-nums text-muted">
                    {shortDate(item.at, true).slice(-5)}
                  </time>
                  <span className="min-w-0 break-words">
                    {item.action}
                    <span className="block text-xs text-muted">{item.admin}</span>
                  </span>
                </li>
              ))}
          </ul>
        </Card>
      ))}
    </AdminFrame>
  );
}
