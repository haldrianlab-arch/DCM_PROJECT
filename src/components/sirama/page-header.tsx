/**
 * Judul halaman dan keterangan singkat di atas isi halaman. `actions` (tombol halaman, hanya
 * untuk peran yang berhak) di kanan judul; di HP turun ke bawah judul.
 */
export function PageHeader({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  /** Isi tambahan di bawah judul, misalnya lokasi rack. */
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="sr-id text-page-title text-ink">{title}</h1>
        {description ? <p className="text-body text-ink-muted">{description}</p> : null}
        {children}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

/** Wadah isi halaman: gutter 16 px di HP, 24 px di desktop (tokens space-4, space-6). */
export function PageBody({ children }: { children: React.ReactNode }) {
  return <main className="flex flex-col gap-8 px-4 py-6 md:px-6 md:py-8">{children}</main>;
}
