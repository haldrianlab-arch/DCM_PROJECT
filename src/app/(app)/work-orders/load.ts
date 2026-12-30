import { cache } from "react";
import { z } from "zod";

import { getDb } from "@/server/db/client";
import { getWorkOrderDetail } from "@/server/queries/work-orders";

/** Satu kali baca per permintaan (judul tab dan isi halaman). Id bukan UUID → null (HAL-30). */
export const loadWorkOrder = cache(async (id: string | undefined) =>
  id && z.uuid().safeParse(id).success ? getWorkOrderDetail(getDb(), id) : null,
);
