import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";
import { ClickableRow } from "./data-table-row";
import {
  stickyFirstCellClass,
  stickyHeadCellClass,
  tableHeadRowClass,
  tableRowClass,
} from "./table-styles";

export type DataColumn = {
  key: string;
  header: string;
  /** Angka rata kanan dengan angka tabular (design-system README). */
  numeric?: boolean;
};

export type DataRow = {
  key: string;
  /** Halaman detail; baris tanpa `href` tidak bisa diklik (misalnya manufacturer). */
  href?: string;
  /** Isi sel sesuai urutan kolom. Sel pertama sebaiknya tautan ke `href`. */
  cells: React.ReactNode[];
  /** Menu baris titik tiga (hanya untuk peran yang berhak). */
  menu?: React.ReactNode;
  /** Nama untuk pembaca layar pada kotak centang baris (bila tabel memakai `selection`). */
  selectLabel?: string;
};

/**
 * Kolom kotak centang di kiri (HAL-08 Cetak label, PR 16). Kotak centang adalah `<input>` biasa
 * milik form `formId` (`form=` attribute) dengan nilai `row.key`, jadi tabel tetap Server
 * Component; `header` berisi kotak "pilih semua" dari halaman.
 */
export type DataSelection = { formId: string; name: string; header: React.ReactNode };

/**
 * KOM-19 Tabel data (design.md §6.1, §8.3): kepala kolom, baris yang bisa diklik, menu baris
 * di ujung kanan. Di HP tabel digeser ke samping di dalam kotaknya sendiri dan kolom pertama
 * tetap menempel di kiri. Server Component: isi sel disiapkan halaman.
 */
function DataTable({
  columns,
  rows,
  label,
  withMenu = false,
  selection,
}: {
  columns: DataColumn[];
  rows: DataRow[];
  /** Nama tabel untuk pembaca layar, misalnya "Daftar model". */
  label: string;
  /** Sediakan kolom menu baris (Admin). */
  withMenu?: boolean;
  selection?: DataSelection;
}) {
  const cellClass = (index: number, numeric?: boolean) =>
    cn(
      "h-table-row px-3 text-body whitespace-nowrap text-ink",
      numeric ? "text-right tabular-nums" : null,
      // Kolom pertama menempel di kiri saat tabel digeser (HP).
      index === 0 ? stickyFirstCellClass : null,
    );

  return (
    <div className="relative overflow-x-auto rounded-card border border-line bg-surface">
      <table aria-label={label} className="w-full border-collapse">
        <thead>
          <tr className={tableHeadRowClass}>
            {selection ? (
              <th scope="col" className="h-table-head w-12 px-1">
                {selection.header}
              </th>
            ) : null}
            {columns.map((column, index) => (
              <th
                key={column.key}
                scope="col"
                className={cn(
                  cellClass(index, column.numeric),
                  "h-table-head text-small font-medium text-ink-muted",
                  index === 0 ? stickyHeadCellClass : null,
                  column.numeric ? null : "text-left",
                )}
              >
                {column.header}
              </th>
            ))}
            {withMenu ? (
              <th scope="col" className="h-table-head w-12 px-1">
                <span className="sr-only">Aksi</span>
              </th>
            ) : null}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const cells = (
              <>
                {selection ? (
                  <td className="w-12 px-1">
                    <label className="flex size-touch-target cursor-pointer items-center justify-center md:size-control-height">
                      <input
                        type="checkbox"
                        form={selection.formId}
                        name={selection.name}
                        value={row.key}
                        aria-label={row.selectLabel ?? row.key}
                        className="size-4 cursor-pointer accent-ink"
                      />
                    </label>
                  </td>
                ) : null}
                {row.cells.map((cell, index) => (
                  <td
                    key={columns[index]?.key ?? index}
                    className={cellClass(index, columns[index]?.numeric)}
                  >
                    {index === 0 ? (
                      // Di HP kolom pertama menempel; lebarnya dibatasi dan teks panjang turun
                      // baris agar tidak menutupi kolom lain dan menu baris saat digeser.
                      // Lebar minimum mencegah nama pendek seperti srv-app-02 terpotong di
                      // setiap tanda hubung.
                      <div className="max-w-56 min-w-28 py-2 break-words whitespace-normal md:max-w-none md:min-w-0 md:py-0 md:whitespace-nowrap">
                        {cell}
                      </div>
                    ) : (
                      cell
                    )}
                  </td>
                ))}
                {withMenu ? <td className="w-12 px-1 text-right">{row.menu}</td> : null}
              </>
            );
            const rowClass = cn("group", tableRowClass);
            return row.href ? (
              <ClickableRow key={row.key} href={row.href} className={rowClass}>
                {cells}
              </ClickableRow>
            ) : (
              <tr key={row.key} className={rowClass}>
                {cells}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Tautan teks di sel pertama menuju halaman detail. */
function CellLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="rounded-control text-body-strong text-ink outline-none hover:underline focus-visible:shadow-ring-focus"
    >
      {children}
    </Link>
  );
}

/**
 * Pagination di bawah tabel (design.md §6.1): keterangan "Menampilkan 1-25 dari 87 model"
 * dan tombol halaman sebelumnya/berikutnya. Tombol tidak tampil bila hanya satu halaman.
 */
function TablePagination({
  summary,
  prevHref,
  nextHref,
}: {
  summary: string;
  prevHref?: string;
  nextHref?: string;
}) {
  const linkClass =
    "inline-flex size-touch-target items-center justify-center rounded-control border border-line bg-surface text-ink outline-none hover:border-line-strong focus-visible:shadow-ring-focus md:size-control-height";
  const disabledClass = cn(linkClass, "pointer-events-none opacity-(--opacity-disabled)");
  return (
    <div className="flex items-center justify-between gap-3">
      <p className="text-small text-ink-muted" aria-live="polite">
        {summary}
      </p>
      {prevHref || nextHref ? (
        <nav aria-label="Halaman" className="flex gap-2">
          {prevHref ? (
            <Link href={prevHref} className={linkClass} aria-label="Halaman sebelumnya">
              <ChevronLeft className="size-icon-inline" aria-hidden />
            </Link>
          ) : (
            <span className={disabledClass} aria-hidden>
              <ChevronLeft className="size-icon-inline" />
            </span>
          )}
          {nextHref ? (
            <Link href={nextHref} className={linkClass} aria-label="Halaman berikutnya">
              <ChevronRight className="size-icon-inline" aria-hidden />
            </Link>
          ) : (
            <span className={disabledClass} aria-hidden>
              <ChevronRight className="size-icon-inline" />
            </span>
          )}
        </nav>
      ) : null}
    </div>
  );
}

export { CellLink, DataTable, TablePagination };
