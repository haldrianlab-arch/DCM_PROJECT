"use client";

import { CircleCheck, Play } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";

import { useUnsavedGuard } from "@/components/sirama/use-unsaved-guard";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FormError } from "@/components/ui/form-field";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import type { WoStatus } from "@/domain/enums";
import { WO_TEXT_MAX } from "@/domain/schemas/work-orders";
import {
  cancelledAtText,
  CHECKLIST_LOCKED_HINT,
  checklistProgressText,
  completedAtText,
  completeShortfallMessage,
  WO_TOAST,
} from "@/domain/work-order-messages";
import { completeShortfall } from "@/domain/work-order-rules";
import { completeWo, startWo, toggleWoItem } from "@/server/actions/work-orders";

export type ChecklistItem = { id: string; text: string; done: boolean };

/** Tombol utama menempel di bawah layar HP di atas bar navigasi (design.md HAL-15). */
const STICKY =
  "sticky bottom-(--spacing-bottom-nav-height) z-20 -mx-4 flex flex-col gap-1 border-t border-line bg-surface px-4 py-3 md:static md:mx-0 md:border-0 md:bg-transparent md:p-0";

/**
 * KOM-37 Checklist pengerjaan (design.md §8.4; US-WO-04). Terjadwal: centang terkunci, tombol
 * "Mulai pekerjaan" (nonaktif dengan alasannya bila belum dapat dimulai). Dikerjakan oleh
 * teknisi yang ditugaskan atau Admin: centang tersimpan langsung (optimistis, dikembalikan bila
 * server menolak), catatan hasil, dan "Selesaikan pekerjaan" yang nonaktif sampai semua item
 * dicentang dan catatan terisi. User lain, Selesai, dan Dibatalkan: hanya dibaca. WO tanpa
 * checklist tidak menampilkan bagian checklist. Server memeriksa semuanya ulang.
 */
export function WoChecklist({
  wo,
  items: serverItems,
  canWork,
  startBlocked,
  photos,
}: {
  wo: {
    id: string;
    status: WoStatus;
    resultNote: string | null;
    cancelReason: string | null;
    completedAt: string | null;
    cancelledAt: string | null;
  };
  items: ChecklistItem[];
  /** Teknisi yang ditugaskan atau Admin (`canWorkOn`). */
  canWork: boolean;
  /** Alasan Mulai belum dapat ditekan (tanpa teknisi, teknisi tidak memenuhi syarat). */
  startBlocked: string | null;
  /** Bagian "Foto bukti" (PR 14), tampil di antara checklist dan catatan hasil. */
  photos?: React.ReactNode;
}) {
  const router = useRouter();
  const toast = useToast();
  // Centang yang sudah dikirim tetapi belum terbaca ulang dari server (optimistis). Centang
  // yang ditolak server dihapus dari sini sehingga kembali ke keadaan server.
  const [overrides, setOverrides] = React.useState<Record<string, boolean>>({});
  const items = serverItems.map((item) =>
    item.id in overrides ? { ...item, done: overrides[item.id] } : item,
  );
  const [note, setNote] = React.useState("");
  const [error, setError] = React.useState<string>();
  const [pending, startTransition] = React.useTransition();

  const working = wo.status === "in_progress" && canWork;
  const { dialog } = useUnsavedGuard(working && note.trim().length > 0 && !pending);
  const done = items.filter((item) => item.done).length;
  const shortfall = completeShortfall(items, note);

  // Centang dikirim berurutan (centang lalu lepas cepat tidak tertukar urutannya di server), dan
  // "Selesaikan" menunggu sampai semua centang tersimpan.
  const queue = React.useRef<Promise<unknown>>(Promise.resolve());
  const [saving, setSaving] = React.useState(0);

  const toggle = (item: ChecklistItem, checked: boolean) => {
    setError(undefined);
    setOverrides((current) => ({ ...current, [item.id]: checked }));
    setSaving((n) => n + 1);
    queue.current = queue.current
      .then(() => toggleWoItem({ id: wo.id, itemId: item.id, done: checked }))
      .then((result) => {
        if (result.ok) return;
        setOverrides((current) => {
          const next = { ...current };
          delete next[item.id];
          return next;
        });
        setError(result.message);
      })
      // Gagal jaringan: antrean tetap berjalan untuk centang berikutnya.
      .catch(() => setError("Centang tidak tersimpan. Muat ulang halaman."))
      .finally(() => setSaving((n) => n - 1));
  };

  const start = () =>
    startTransition(async () => {
      setError(undefined);
      const result = await startWo({ id: wo.id });
      if (!result.ok) return setError(result.message);
      toast({ title: WO_TOAST.started });
      router.refresh();
    });

  const complete = () =>
    startTransition(async () => {
      setError(undefined);
      const result = await completeWo({ id: wo.id, resultNote: note });
      if (!result.ok) return setError(result.message);
      setNote("");
      toast({ title: WO_TOAST.completed });
      router.refresh();
    });

  return (
    <div className="flex flex-col gap-6">
      {items.length > 0 ? (
        <section aria-labelledby="wo-checklist" className="flex flex-col gap-3">
          <div className="flex flex-col gap-2">
            <h2 id="wo-checklist" className="text-section-title text-ink">
              Checklist{" "}
              <span className="text-body text-ink-muted" data-testid="checklist-progress">
                · {checklistProgressText(done, items.length)}
              </span>
            </h2>
            {wo.status === "in_progress" || wo.status === "done" ? (
              <Progress
                value={(done / items.length) * 100}
                label={`Kemajuan checklist: ${checklistProgressText(done, items.length)}`}
              />
            ) : null}
          </div>
          <ul className="flex flex-col divide-y divide-line rounded-card border border-line bg-surface">
            {items.map((item) => {
              const id = `wo-item-${item.id}`;
              return (
                <li key={item.id}>
                  <label
                    htmlFor={id}
                    className={
                      working
                        ? "flex min-h-touch-target cursor-pointer items-start gap-3 px-3 py-2.5 md:min-h-control-height"
                        : "flex min-h-touch-target items-start gap-3 px-3 py-2.5 md:min-h-control-height"
                    }
                    data-testid="checklist-item"
                  >
                    <Checkbox
                      id={id}
                      className="mt-0.5"
                      checked={item.done}
                      disabled={!working}
                      onCheckedChange={(checked) => toggle(item, checked === true)}
                    />
                    <span className="text-body text-ink">{item.text}</span>
                  </label>
                </li>
              );
            })}
          </ul>
          {wo.status === "scheduled" ? (
            <p className="text-small text-ink-muted">{CHECKLIST_LOCKED_HINT}</p>
          ) : null}
        </section>
      ) : null}

      {photos}

      {wo.status === "done" ? (
        <section aria-labelledby="wo-result" className="flex flex-col gap-2">
          <h2 id="wo-result" className="text-section-title text-ink">
            Catatan hasil
          </h2>
          <p className="text-body whitespace-pre-line text-ink">{wo.resultNote}</p>
          {wo.completedAt ? (
            <p className="text-small text-ink-muted">{completedAtText(wo.completedAt)}</p>
          ) : null}
        </section>
      ) : null}

      {wo.status === "cancelled" ? (
        <section aria-labelledby="wo-cancel" className="flex flex-col gap-2">
          <h2 id="wo-cancel" className="text-section-title text-ink">
            Alasan pembatalan
          </h2>
          <p className="text-body whitespace-pre-line text-ink">{wo.cancelReason}</p>
          {wo.cancelledAt ? (
            <p className="text-small text-ink-muted">{cancelledAtText(wo.cancelledAt)}</p>
          ) : null}
        </section>
      ) : null}

      {working ? (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="wo-result-note" className="text-body-strong text-ink">
            Catatan hasil
          </label>
          <Textarea
            id="wo-result-note"
            rows={4}
            maxLength={WO_TEXT_MAX}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </div>
      ) : null}

      <FormError message={error} />

      {wo.status === "scheduled" && canWork ? (
        <div className={STICKY}>
          <Button
            size="lg"
            className="w-full md:h-control-height md:w-auto md:self-start md:px-3"
            onClick={start}
            loading={pending}
            disabled={!!startBlocked}
          >
            <Play aria-hidden />
            Mulai pekerjaan
          </Button>
          {startBlocked ? (
            <p className="text-small text-ink-muted" data-testid="start-blocked">
              {startBlocked}
            </p>
          ) : null}
        </div>
      ) : null}

      {working ? (
        <div className={STICKY}>
          <Button
            size="lg"
            className="w-full md:h-control-height md:w-auto md:self-start md:px-3"
            onClick={complete}
            loading={pending}
            disabled={!!shortfall || saving > 0}
          >
            <CircleCheck aria-hidden />
            Selesaikan pekerjaan
          </Button>
          {shortfall ? (
            <p className="text-small text-ink-muted" data-testid="complete-shortfall">
              {completeShortfallMessage(shortfall)}
            </p>
          ) : null}
        </div>
      ) : null}
      {dialog}
    </div>
  );
}
