"use client";

import Link from "next/link";
import * as React from "react";

import { AuditCompare } from "@/components/sirama/audit-compare";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { formatDateTime } from "@/lib/format";
import { AUDIT_ACTION_LABEL, AUDIT_ENTITY_LABEL } from "@/lib/labels";
import {
  stickyFirstCellClass,
  stickyHeadCellClass,
  tableHeadRowClass,
  tableRowClass,
} from "@/components/ui/table-styles";
import { cn } from "@/lib/utils";
import type { AuditEntryView } from "@/server/queries/audit";

/**
 * Tabel audit dengan panel MOD-09 (design.md HAL-27 dan HAL-10 tab Riwayat; US-AUD-01 AC1,
 * AC4). Klik baris (atau Enter pada tombol waktu) membuka panel samping berisi waktu, pelaku,
 * aksi, objek (tautan bila masih ada), dan KOM-45. Tidak ada aksi ubah atau hapus (AC3).
 * `compact` = kolom waktu, pelaku, aksi saja (tab Riwayat device).
 */
export function AuditTable({
  entries,
  label,
  compact = false,
}: {
  entries: AuditEntryView[];
  label: string;
  compact?: boolean;
}) {
  const [openId, setOpenId] = React.useState<string | null>(null);
  const open = entries.find((entry) => entry.id === openId) ?? null;
  const headers = compact
    ? ["Waktu", "Pelaku", "Aksi"]
    : ["Waktu", "Pelaku", "Aksi", "Jenis objek", "Objek"];
  const cellClass = (index: number) =>
    cn(
      "h-table-row px-3 text-body whitespace-nowrap text-ink",
      index === 0 ? stickyFirstCellClass : null,
    );

  return (
    <>
      <div className="relative overflow-x-auto rounded-card border border-line bg-surface">
        <table aria-label={label} className="w-full border-collapse">
          <thead>
            <tr className={tableHeadRowClass}>
              {headers.map((header, index) => (
                <th
                  key={header}
                  scope="col"
                  className={cn(
                    cellClass(index),
                    "h-table-head text-left text-small font-medium text-ink-muted",
                    index === 0 ? stickyHeadCellClass : null,
                  )}
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => {
              const cells = [
                <button
                  key="at"
                  type="button"
                  onClick={() => setOpenId(entry.id)}
                  className="rounded-control text-left text-body-strong text-ink outline-none hover:underline focus-visible:shadow-ring-focus"
                >
                  {formatDateTime(entry.at)}
                </button>,
                entry.actorName,
                AUDIT_ACTION_LABEL[entry.action],
                ...(compact
                  ? []
                  : [
                      AUDIT_ENTITY_LABEL[entry.entityType],
                      <span key="label" className="sr-id">
                        {entry.entityLabel}
                      </span>,
                    ]),
              ];
              return (
                <tr
                  key={entry.id}
                  onClick={(event) => {
                    if ((event.target as Element).closest("a, button")) return;
                    setOpenId(entry.id);
                  }}
                  className={cn("group cursor-pointer", tableRowClass)}
                >
                  {cells.map((cell, index) => (
                    <td key={headers[index]} className={cellClass(index)}>
                      {cell}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Sheet open={!!open} onOpenChange={(next) => !next && setOpenId(null)}>
        {open ? (
          <SheetContent title="Detail audit">
            <div className="flex flex-col gap-1" data-testid="audit-detail">
              <p className="text-body text-ink-muted">
                {formatDateTime(open.at, true)} · {open.actorName} ·{" "}
                {AUDIT_ACTION_LABEL[open.action]}
              </p>
              <p className="text-body text-ink">
                {AUDIT_ENTITY_LABEL[open.entityType]}{" "}
                {open.href ? (
                  <Link
                    href={open.href}
                    className="rounded-control sr-id text-air outline-none hover:underline focus-visible:shadow-ring-focus"
                  >
                    {open.entityLabel}
                  </Link>
                ) : (
                  <span className="sr-id">{open.entityLabel}</span>
                )}
              </p>
            </div>
            <AuditCompare rows={open.diff} />
          </SheetContent>
        ) : null}
      </Sheet>
    </>
  );
}
