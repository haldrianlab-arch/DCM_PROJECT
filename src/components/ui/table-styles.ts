/**
 * Gaya bersama semua tabel (KOM-19 DataTable, tabel audit log, tabel rack di pohon lokasi,
 * perbandingan audit). Keputusan PR 13 (pilihan B): kepala kolom berlatar `muted`, baris genap
 * berlatar `canvas` (zebra) agar mata mudah mengikuti satu baris di tabel lebar, dan baris yang
 * disorot berlatar `muted` (desktop saja). Semua warna abu-abu netral dari token, sehingga
 * lencana status tetap menjadi satu-satunya warna di dalam tabel.
 */
export const tableHeadRowClass = "border-b border-line bg-muted";

export const tableRowClass =
  "border-b border-line last:border-b-0 even:bg-canvas md:hover:bg-muted";

/**
 * Sel pertama yang menempel di kiri saat tabel digeser (HP): butuh latar sendiri yang mengikuti
 * zebra baris, karena isi sel lain lewat di bawahnya. Baris wajib memakai kelas `group`.
 */
export const stickyFirstCellClass =
  "sticky left-0 z-10 bg-surface group-even:bg-canvas md:static md:bg-transparent";

/** Sel kepala kolom pertama yang menempel: latarnya sama dengan kepala kolom. */
export const stickyHeadCellClass = "bg-muted";
