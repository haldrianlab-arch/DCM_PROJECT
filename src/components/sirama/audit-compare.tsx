import type { AuditDiffRow } from "@/domain/audit-diff";
import { tableHeadRowClass } from "@/components/ui/table-styles";
import { cn } from "@/lib/utils";

/**
 * KOM-45 Perbandingan audit (design.md §8.4, dipakai MOD-09): kolom "Sebelum" dan "Sesudah"
 * berisi field dan nilainya. Field yang berubah di atas dan disorot: Sebelum berlatar
 * `status-red-soft`, Sesudah `status-green-soft`. Aksi Buat: Sebelum kosong; Hapus: Sesudah
 * kosong. Urutan dan teks nilai sudah disiapkan `auditDiff` di server.
 */
export function AuditCompare({ rows }: { rows: AuditDiffRow[] }) {
  if (rows.length === 0) {
    return <p className="text-body text-ink-muted">Tidak ada data yang dicatat.</p>;
  }
  const cell = "border-b border-line px-3 py-2 align-top text-body break-words";
  return (
    <div className="overflow-x-auto rounded-card border border-line">
      <table className="w-full table-fixed border-collapse" aria-label="Perbandingan data">
        <thead>
          <tr className={tableHeadRowClass}>
            {["Field", "Sebelum", "Sesudah"].map((header) => (
              <th
                key={header}
                scope="col"
                className="h-table-head px-3 text-left text-small font-medium text-ink-muted"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.field} data-changed={row.changed || undefined} className="even:bg-canvas">
              <th scope="row" className={cn(cell, "text-left font-normal text-ink-muted")}>
                {row.label}
              </th>
              <td
                className={cn(
                  cell,
                  "text-ink",
                  row.changed && row.before !== null && "bg-status-red-soft text-status-red-text",
                )}
              >
                {row.before ?? ""}
              </td>
              <td
                className={cn(
                  cell,
                  "text-ink",
                  row.changed &&
                    row.after !== null &&
                    "bg-status-green-soft text-status-green-text",
                )}
              >
                {row.after ?? ""}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
