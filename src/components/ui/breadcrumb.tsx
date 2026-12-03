import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { Fragment } from "react";

export type BreadcrumbItem = { label: string; href?: string };

/**
 * KOM-29 Breadcrumb (design.md §5.5): jejak lokasi di bawah header, misalnya
 * "Inventaris / Lokasi / RK-A01". Setiap bagian yang punya halaman dapat diklik kecuali yang
 * terakhir; nama grup menu (Inventaris) tidak punya halaman. Di HP diringkas menjadi satu
 * tautan kembali ke halaman induk.
 */
function Breadcrumb({ items }: { items: BreadcrumbItem[] }) {
  const parents = items.slice(0, -1);
  const back = [...parents].reverse().find((item) => item.href);

  return (
    <nav aria-label="Breadcrumb">
      <ol className="hidden flex-wrap items-center gap-1.5 text-small text-ink-muted md:flex">
        {items.map((item, index) => {
          const last = index === items.length - 1;
          return (
            <Fragment key={`${item.label}-${index}`}>
              <li className="sr-id">
                {item.href && !last ? (
                  <Link
                    href={item.href}
                    className="rounded-control text-ink-muted outline-none hover:text-ink hover:underline focus-visible:shadow-ring-focus"
                  >
                    {item.label}
                  </Link>
                ) : (
                  <span aria-current={last ? "page" : undefined} className={last ? "text-ink" : ""}>
                    {item.label}
                  </span>
                )}
              </li>
              {last ? null : (
                <li aria-hidden className="text-line-strong">
                  /
                </li>
              )}
            </Fragment>
          );
        })}
      </ol>
      {back?.href ? (
        <Link
          href={back.href}
          className="flex min-h-touch-target items-center gap-1 text-body-strong text-air outline-none focus-visible:shadow-ring-focus md:hidden"
        >
          <ChevronLeft className="size-icon-inline" aria-hidden />
          <span className="sr-id">{back.label}</span>
        </Link>
      ) : null}
    </nav>
  );
}

export { Breadcrumb };
