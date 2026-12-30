import { ListChecks } from "lucide-react";
import type { Metadata } from "next";

import { PageBody, PageHeader } from "@/components/sirama/page-header";
import { WoCard } from "@/components/sirama/wo-card";
import { EmptyState } from "@/components/ui/empty-state";
import { todayWIB } from "@/domain/dates";
import { MY_TASKS_EMPTY, TASK_GROUP_LABEL } from "@/domain/work-order-messages";
import { TASK_GROUPS, taskGroup } from "@/domain/work-order-rules";
import { requireRole } from "@/server/authz";
import { getDb } from "@/server/db/client";
import { getMyTasks, type WoCardRow } from "@/server/queries/work-orders";

export const metadata: Metadata = { title: "Tugas saya" };

/**
 * HAL-03 Tugas saya (design.md §9; US-WO-05 AC3), khusus Teknisi; peran lain HAL-29. WO milik
 * teknisi yang belum Selesai/Dibatalkan sebagai kartu (KOM-42), dikelompokkan menurut tenggat
 * WIB: Terlambat, Hari ini, 7 hari ke depan, Nanti. Kelompok kosong tidak ditampilkan; dalam
 * kelompok tenggat terdekat dulu. Tanpa breadcrumb (design.md §5.5).
 */
export default async function MyTasksPage() {
  const user = await requireRole("technician");
  const today = todayWIB();
  const tasks = await getMyTasks(getDb(), user.id);
  const groups = new Map<string, WoCardRow[]>();
  for (const task of tasks) {
    const group = taskGroup(task.due, today);
    groups.set(group, [...(groups.get(group) ?? []), task]);
  }

  return (
    <PageBody>
      <PageHeader title="Tugas saya" />
      {tasks.length === 0 ? (
        <EmptyState icon={ListChecks} message={MY_TASKS_EMPTY} />
      ) : (
        <div className="flex flex-col gap-6">
          {TASK_GROUPS.filter((group) => groups.has(group)).map((group) => (
            <section
              key={group}
              aria-labelledby={`task-group-${group}`}
              className="flex flex-col gap-3"
              data-testid={`task-group-${group}`}
            >
              <h2 id={`task-group-${group}`} className="text-body-strong text-ink">
                {TASK_GROUP_LABEL[group]} ({groups.get(group)?.length ?? 0})
              </h2>
              <ul className="grid gap-3 md:grid-cols-2">
                {groups.get(group)?.map((wo) => (
                  <li key={wo.id}>
                    <WoCard wo={wo} today={today} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </PageBody>
  );
}
