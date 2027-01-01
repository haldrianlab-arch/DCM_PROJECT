"use client";

import { Camera, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";

import { ConfirmDialog } from "@/components/sirama/confirm-dialog";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-field";
import { useToast } from "@/components/ui/toast";
import type { WoStatus } from "@/domain/enums";
import {
  canChangePhotos,
  PHOTO_ADD_LABEL,
  PHOTO_DELETE_DESCRIPTION,
  PHOTO_DELETE_TITLE,
  PHOTO_EMPTY_TEXT,
  PHOTO_LIMIT_HINT,
  PHOTO_OPTIONAL_HINT,
  PHOTO_READ_FAILED_MESSAGE,
  PHOTO_SECTION_TITLE,
  PHOTO_TOAST,
  PHOTO_UPLOAD_FAILED_MESSAGE,
  photoAlt,
  photoCountText,
  WO_PHOTO_ACCEPT,
  WO_PHOTO_MAX_COUNT,
} from "@/domain/wo-photos";
import { resizeImage } from "@/lib/resize-image";
import { deleteWoPhoto, uploadWoPhoto } from "@/server/actions/work-orders";

export type WoPhotoItem = { id: string; fileName: string };

const photoUrl = (id: string) => `/api/wo-photos/${id}`;

/**
 * Bagian "Foto bukti" HAL-15 (US-PHOTO-01; design.md HAL-15 keputusan PR 14), di antara
 * checklist dan catatan hasil.
 *
 * - WO Dikerjakan, dibuka teknisi yang ditugaskan atau Admin: thumbnail, tombol "Tambah foto"
 *   (kamera atau galeri di HP), dan tombol hapus per foto (MOD-06). Foto dikecilkan di browser
 *   lalu dikirim ke server action; server memeriksa semuanya ulang.
 * - User lain, atau WO Selesai/Dibatalkan: thumbnail saja; bagian disembunyikan bila tanpa foto.
 * Klik thumbnail membuka foto ukuran penuh di tab baru (lewat route yang mengecek login).
 */
export function WoPhotos({
  wo,
  photos,
  canWork,
}: {
  wo: { id: string; number: string; status: WoStatus };
  photos: WoPhotoItem[];
  /** Teknisi yang ditugaskan atau Admin (`canWorkOn`). */
  canWork: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const input = React.useRef<HTMLInputElement>(null);
  const [error, setError] = React.useState<string>();
  const [uploading, setUploading] = React.useState(false);
  const [deleting, setDeleting] = React.useState<WoPhotoItem | null>(null);

  const editable = canWork && canChangePhotos(wo.status);
  const full = photos.length >= WO_PHOTO_MAX_COUNT;
  if (!editable && photos.length === 0) return null;

  const upload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError(undefined);
    setUploading(true);
    try {
      let prepared: File;
      try {
        prepared = await resizeImage(file);
      } catch {
        setError(PHOTO_READ_FAILED_MESSAGE);
        return;
      }
      const form = new FormData();
      form.set("id", wo.id);
      form.set("photo", prepared);
      const result = await uploadWoPhoto(form);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      toast({ title: PHOTO_TOAST.added });
      router.refresh();
    } catch {
      setError(PHOTO_UPLOAD_FAILED_MESSAGE);
    } finally {
      setUploading(false);
    }
  };

  const remove = async () => {
    if (!deleting) return;
    setError(undefined);
    const result = await deleteWoPhoto({ id: wo.id, photoId: deleting.id });
    setDeleting(null);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    toast({ title: PHOTO_TOAST.deleted });
    router.refresh();
  };

  return (
    <section aria-labelledby="wo-photos" className="flex flex-col gap-3" data-testid="wo-photos">
      <div className="flex flex-col gap-1">
        <h2 id="wo-photos" className="text-section-title text-ink">
          {PHOTO_SECTION_TITLE}{" "}
          <span className="text-body text-ink-muted" data-testid="wo-photo-count">
            · {photoCountText(photos.length)}
          </span>
        </h2>
        {editable ? (
          <p className="text-small text-ink-muted">
            {full ? PHOTO_LIMIT_HINT : PHOTO_OPTIONAL_HINT}
          </p>
        ) : null}
      </div>

      {photos.length > 0 ? (
        <ul className="grid grid-cols-3 gap-2 md:flex md:flex-wrap md:gap-3">
          {photos.map((photo, index) => (
            <li key={photo.id} className="relative md:w-40" data-testid="wo-photo">
              <a
                href={photoUrl(photo.id)}
                target="_blank"
                rel="noopener"
                className="block overflow-hidden rounded-card border border-line bg-muted outline-none focus-visible:shadow-ring-focus"
              >
                {/* Foto private dari route sendiri yang mengecek login; next/image tidak dipakai
                    karena pengoptimalnya tidak membawa cookie sesi. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photoUrl(photo.id)}
                  alt={photoAlt(index, wo.number)}
                  loading="lazy"
                  className="aspect-square w-full object-cover"
                />
              </a>
              {editable ? (
                <Button
                  variant="secondary"
                  className="absolute top-1 right-1 size-touch-target p-0 md:size-control-height"
                  aria-label={`Hapus ${photoAlt(index, wo.number)}`}
                  onClick={() => setDeleting(photo)}
                >
                  <Trash2 aria-hidden />
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-body text-ink-muted">{PHOTO_EMPTY_TEXT}</p>
      )}

      {editable ? (
        <div>
          <input
            ref={input}
            type="file"
            accept={WO_PHOTO_ACCEPT}
            className="hidden"
            onChange={upload}
            data-testid="wo-photo-input"
          />
          <Button
            variant="secondary"
            className="w-full md:w-auto"
            onClick={() => input.current?.click()}
            loading={uploading}
            disabled={full}
          >
            <Camera aria-hidden />
            {PHOTO_ADD_LABEL}
          </Button>
        </div>
      ) : null}

      <FormError message={error} />

      {deleting ? (
        <ConfirmDialog
          open
          onOpenChange={(open) => !open && setDeleting(null)}
          variant="danger"
          title={PHOTO_DELETE_TITLE}
          description={PHOTO_DELETE_DESCRIPTION}
          confirmLabel="Hapus foto"
          onConfirm={remove}
        />
      ) : null}
    </section>
  );
}
