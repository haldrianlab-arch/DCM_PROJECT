/**
 * Enum PostgreSQL (tech.md §4.1). Daftar nilai diambil dari `src/domain` agar satu sumber.
 * Path relatif (bukan @/) karena berkas skema juga dibaca drizzle-kit.
 */
import { pgEnum } from "drizzle-orm/pg-core";

import {
  AUDIT_ACTIONS,
  AUDIT_ENTITIES,
  CABLE_TYPES,
  DEVICE_STATUSES,
  FUNCTION_CATEGORIES,
  INTERVAL_UNITS,
  NOTIFICATION_TYPES,
  PORT_KINDS,
  RACK_FACES,
  WO_STATUSES,
  WO_TYPES,
} from "../../../domain/enums";
import { ROLES, SKILLS } from "../../../domain/roles";

export const roleEnum = pgEnum("role", ROLES);
export const skillEnum = pgEnum("skill", SKILLS);
export const functionCategoryEnum = pgEnum("function_category", FUNCTION_CATEGORIES);
export const deviceStatusEnum = pgEnum("device_status", DEVICE_STATUSES);
export const rackFaceEnum = pgEnum("rack_face", RACK_FACES);
export const portKindEnum = pgEnum("port_kind", PORT_KINDS);
export const cableTypeEnum = pgEnum("cable_type", CABLE_TYPES);
export const intervalUnitEnum = pgEnum("interval_unit", INTERVAL_UNITS);
export const woTypeEnum = pgEnum("wo_type", WO_TYPES);
export const woStatusEnum = pgEnum("wo_status", WO_STATUSES);
export const notificationTypeEnum = pgEnum("notification_type", NOTIFICATION_TYPES);
export const auditActionEnum = pgEnum("audit_action", AUDIT_ACTIONS);
export const auditEntityEnum = pgEnum("audit_entity", AUDIT_ENTITIES);
