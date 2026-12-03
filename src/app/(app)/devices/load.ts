import { cache } from "react";
import { z } from "zod";

import { getDb } from "@/server/db/client";
import { getDeviceDetail } from "@/server/queries/devices";

/** Satu kali baca per permintaan (judul tab dan isi halaman). Id bukan UUID → null (HAL-30). */
export const loadDevice = cache(async (id: string | undefined) =>
  id && z.uuid().safeParse(id).success ? getDeviceDetail(getDb(), id) : null,
);
