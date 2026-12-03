import { ChevronRight } from "lucide-react";
import Link from "next/link";

/**
 * KOM-43 Kartu lokasi (design.md §8.4): lokasi singkat 20 px untuk dibaca cepat di depan
 * rack, diikuti site dan room dalam teks kecil, serta tautan ke detail rack bila device ada
 * di rack. Dipakai HAL-10 versi HP.
 */
export function LocationCard({
  location,
  place,
  rack,
}: {
  /** Lokasi singkat (§6.5), misalnya "RK-A01 · U39-U40". */
  location: string;
  /** "Kampus Utama / Ruang Server Gedung A", atau keterangan tanpa penempatan. */
  place: string;
  rack: { id: string; name: string } | null;
}) {
  return (
    <section
      aria-label="Lokasi"
      className="flex flex-col gap-1 rounded-card border border-line bg-surface p-4"
      data-testid="location-card"
    >
      <p className="sr-id text-location-lg text-ink">{location}</p>
      <p className="text-small text-ink-muted">{place}</p>
      {rack ? (
        <Link
          href={`/racks/${rack.id}`}
          className="mt-1 inline-flex min-h-touch-target items-center gap-1 self-start rounded-control text-body-strong text-air outline-none hover:underline focus-visible:shadow-ring-focus"
        >
          Lihat rack {rack.name}
          <ChevronRight className="size-icon-inline" aria-hidden />
        </Link>
      ) : null}
    </section>
  );
}
