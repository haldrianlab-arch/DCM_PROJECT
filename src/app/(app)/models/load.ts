import { cache } from "react";
import { z } from "zod";

import { getDb } from "@/server/db/client";
import { getModelDetail } from "@/server/queries/catalog";

/** Satu kali baca per permintaan (judul tab dan isi halaman). Id bukan UUID → null (HAL-30). */
export const loadModel = cache(async (id: string | undefined) =>
  id && z.uuid().safeParse(id).success ? getModelDetail(getDb(), id) : null,
);
