/**
 * Cookie pilihan room terakhir di peta room dashboard (KOM-34: "diingat di browser"). Cookie,
 * bukan localStorage, agar server langsung merender room yang tersimpan tanpa kedipan dari room
 * bawaan (keputusan PR 13). Isinya hanya id room; tidak rahasia.
 */
export const ROOM_MAP_COOKIE = "sirama-room";

/** Setahun, dalam detik. */
export const ROOM_MAP_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
