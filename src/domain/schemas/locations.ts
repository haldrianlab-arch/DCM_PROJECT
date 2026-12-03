/**
 * Skema validasi site, room, dan rack (PRD Lampiran C). Satu skema dipakai dua kali: oleh
 * form di browser (react-hook-form) dan oleh server action, yang selalu memvalidasi ulang
 * karena permintaan bisa dikirim tanpa lewat form (tech.md §7 langkah 2).
 *
 * Murni: tanpa database, Next.js, atau React.
 */
import { z } from "zod";

export const RACK_HEIGHT_MIN = 1;
export const RACK_HEIGHT_MAX = 60;
export const RACK_HEIGHT_DEFAULT = 42;

const HEIGHT_MESSAGE = `Tinggi harus ${RACK_HEIGHT_MIN} sampai ${RACK_HEIGHT_MAX}U.`;
const CAPACITY_MESSAGE = "Kapasitas daya harus lebih dari 0 W. Kosongkan bila tidak diketahui.";

const name = (entity: string) =>
  z
    .string({ error: `Isi nama ${entity}.` })
    .trim()
    .min(1, { error: `Isi nama ${entity}.` });

const id = z.uuid({ error: "Data tidak ditemukan." });

export const siteSchema = z.object({ name: name("site") });

export const roomSchema = z.object({
  name: name("room"),
  siteId: z.uuid({ error: "Pilih site." }),
});

export const rackSchema = z.object({
  name: name("rack"),
  roomId: z.uuid({ error: "Pilih room." }),
  heightU: z
    .number({ error: "Isi tinggi rack." })
    .int({ error: HEIGHT_MESSAGE })
    .min(RACK_HEIGHT_MIN, { error: HEIGHT_MESSAGE })
    .max(RACK_HEIGHT_MAX, { error: HEIGHT_MESSAGE }),
  /** Should (US-RAK-03): opsional, watt. */
  powerCapacityW: z
    .number({ error: CAPACITY_MESSAGE })
    .int({ error: CAPACITY_MESSAGE })
    .positive({ error: CAPACITY_MESSAGE })
    .nullable(),
});

export const updateSiteSchema = siteSchema.extend({ id });
export const updateRoomSchema = roomSchema.extend({ id });
export const updateRackSchema = rackSchema.extend({ id });
export const deleteLocationSchema = z.object({ id });

export type SiteInput = z.infer<typeof siteSchema>;
export type RoomInput = z.infer<typeof roomSchema>;
export type RackInput = z.infer<typeof rackSchema>;
