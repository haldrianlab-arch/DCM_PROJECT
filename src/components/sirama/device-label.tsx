import { LABEL_HEIGHT_MM, LABEL_WIDTH_MM, labelImageUrl } from "@/domain/qr-label";

/**
 * Seksi "Label QR" di tab Ringkasan dan blok Detail HP (HAL-10, US-DEV-04 AC1; keputusan
 * PR 12, P2 = A): gambar label KOM-41 yang sama persis dengan berkas "Unduh label", untuk
 * semua peran. Lebar sekitar ukuran asli 63,5 mm (240 px pada 96 dpi).
 */
export function DeviceLabel({ assetTag }: { assetTag: string }) {
  return (
    <section aria-labelledby="device-label" className="flex flex-col gap-3">
      <h2 id="device-label" className="text-section-title text-ink">
        Label QR
      </h2>
      {/* SVG dari route sendiri; next/image tidak dipakai karena tidak mengoptimasi SVG. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={labelImageUrl(assetTag)}
        alt={`Label QR ${assetTag}`}
        width={240}
        height={Math.round((240 * LABEL_HEIGHT_MM) / LABEL_WIDTH_MM)}
        className="w-60 max-w-full rounded-control border border-line"
      />
    </section>
  );
}
