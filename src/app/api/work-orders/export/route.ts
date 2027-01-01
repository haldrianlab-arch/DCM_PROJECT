import type { NextRequest } from "next/server";

import { todayWIB } from "@/domain/dates";
import {
  EXPORT_INVALID_PERIOD_MESSAGE,
  EXPORT_TOO_MANY_MESSAGE,
  exportFileName,
  listSheet,
  summarySheet,
  WO_EXPORT_MAX_ROWS,
} from "@/domain/wo-export";
import { NO_TECHNICIAN_TEXT } from "@/domain/work-order-messages";
import { ROLE_LABEL } from "@/lib/labels";
import type { SearchParams } from "@/lib/list-params";
import { userFromHeaders } from "@/server/authz";
import { getDb } from "@/server/db/client";
import {
  countWorkOrders,
  getWoFilterTechnicians,
  listWorkOrdersForExport,
  NO_TECHNICIAN_FILTER,
  WO_DUE_FILTER_LABEL,
  woListFiltersOf,
} from "@/server/queries/work-orders";
import { buildXlsx } from "@/server/wo-export-file";

/**
 * Ekspor Excel rekap work order (US-WO-08, rencana PR 15; tech.md §9.2). Filter dibaca dengan
 * `woListFiltersOf`, fungsi yang sama dengan HAL-13, sehingga isi berkas sama dengan daftar
 * yang tampil (semua halaman, urutan sama).
 *
 * - Wajib login, semua peran (PRD §5: semua peran melihat WO; keputusan PR 15 P3 = A). Tanpa
 *   sesi 401, tidak dialihkan ke login.
 * - Periode terbalik 400; lebih dari `WO_EXPORT_MAX_ROWS` WO 400 dengan saran mempersempit.
 * - Hanya membaca, jadi tidak dicatat di audit log.
 */
export async function GET(request: NextRequest) {
  const user = await userFromHeaders(request.headers);
  if (!user) return text("Masuk dulu untuk mengekspor work order.", 401);

  const db = getDb();
  const today = todayWIB();
  const technicians = await getWoFilterTechnicians(db);
  const raw: SearchParams = Object.fromEntries(request.nextUrl.searchParams);
  const { invalidPeriod, ...filters } = woListFiltersOf(
    raw,
    technicians.map((tech) => tech.id),
  );
  if (invalidPeriod) return text(EXPORT_INVALID_PERIOD_MESSAGE, 400);

  const listFilters = { ...filters, today };
  if ((await countWorkOrders(db, listFilters)) > WO_EXPORT_MAX_ROWS) {
    return text(EXPORT_TOO_MANY_MESSAGE, 400);
  }
  const rows = await listWorkOrdersForExport(db, listFilters, WO_EXPORT_MAX_ROWS);
  const technicianLabel =
    filters.technician === NO_TECHNICIAN_FILTER
      ? NO_TECHNICIAN_TEXT
      : technicians.find((tech) => tech.id === filters.technician)?.name;
  const file = await buildXlsx([
    summarySheet({
      rows,
      filters: {
        ...filters,
        technicianLabel,
        dueLabel: filters.due ? WO_DUE_FILTER_LABEL[filters.due] : undefined,
      },
      today,
      now: new Date(),
      requester: `${user.name} (${ROLE_LABEL[user.role]})`,
    }),
    listSheet(rows, today),
  ]);

  return new Response(new Uint8Array(file), {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${exportFileName(filters.from, filters.to, today)}"`,
      "Content-Length": String(file.length),
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}

function text(message: string, status: number) {
  return new Response(message, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}
