import { z } from "zod";

import { NOTIFICATION_NOT_FOUND_MESSAGE } from "../notification-messages";

/** Buka satu notifikasi (US-NOTIF-03 AC2). */
export const notificationIdSchema = z.object({
  id: z.uuid({ error: NOTIFICATION_NOT_FOUND_MESSAGE }),
});
