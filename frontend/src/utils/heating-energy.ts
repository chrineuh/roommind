/**
 * Heat energy per room and day for the heating tab: oil per day from a meter
 * or burner runtime, shared out by each room's full-load hours.
 */
import { onIntervals, type HistoryPoint } from "./heating-history";

export interface RoomHeatDay {
  day: string;
  load_h: number;
  degree_h: number;
  outdoor_avg: number | null;
}

export interface RoomHeatRooms {
  area_id: string;
  name: string;
  days: RoomHeatDay[];
}

export const localDay = (ts: number) => {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

/** Heat delivered per litre of heating oil: ~10 kWh/L calorific value at ~90 % efficiency. */
export const KWH_PER_LITRE = 9;

/** Oil used per local day: meter increases, or burner hours × nozzle flow. */
export function oilPerDay(
  oil: HistoryPoint[] | undefined,
  burner: HistoryPoint[] | undefined,
  nozzleLph: number,
  start: number,
  end: number,
): Record<string, number> {
  const out: Record<string, number> = {};
  if (oil && oil.length > 1) {
    let prev: number | null = null;
    for (const p of oil) {
      const v = Number(p.state);
      if (!Number.isFinite(v)) continue;
      if (prev !== null && v > prev) out[localDay(p.ts)] = (out[localDay(p.ts)] ?? 0) + (v - prev);
      prev = v;
    }
    return out;
  }
  if (burner && nozzleLph > 0) {
    for (const i of onIntervals(burner, start, end)) {
      // Split a run at local midnight so each day gets its share
      let from = i.start;
      while (from < i.end) {
        const midnight = new Date(from);
        midnight.setHours(24, 0, 0, 0);
        const to = Math.min(i.end, midnight.getTime());
        out[localDay(from)] = (out[localDay(from)] ?? 0) + ((to - from) / 3_600_000) * nozzleLph;
        from = to;
      }
    }
  }
  return out;
}

export interface RoomSummary {
  area_id: string;
  name: string;
  /** Mean per day over the last 7 days and the 7 before, in kWh (or full-load hours without oil data). */
  recent: number | null;
  previous: number | null;
  /** Per 100 Kelvin-hours (weather neutral), last 7 days and the 7 before. */
  recentNorm: number | null;
  previousNorm: number | null;
}

/** kWh (or full-load hours) per room and day. */
export function roomEnergy(
  rooms: RoomHeatRooms[],
  oilByDay: Record<string, number>,
): { unit: "kwh" | "h"; byRoom: Record<string, Record<string, number>> } {
  const useOil = Object.keys(oilByDay).length > 0;
  const loadByDay: Record<string, number> = {};
  for (const r of rooms)
    for (const d of r.days) loadByDay[d.day] = (loadByDay[d.day] ?? 0) + d.load_h;
  const byRoom: Record<string, Record<string, number>> = {};
  for (const r of rooms) {
    byRoom[r.area_id] = {};
    for (const d of r.days) {
      if (!useOil) {
        byRoom[r.area_id][d.day] = d.load_h;
        continue;
      }
      const total = loadByDay[d.day];
      const kwh = (oilByDay[d.day] ?? 0) * KWH_PER_LITRE;
      byRoom[r.area_id][d.day] = total > 0 ? (kwh * d.load_h) / total : 0;
    }
  }
  return { unit: useOil ? "kwh" : "h", byRoom };
}

export function summarize(
  rooms: RoomHeatRooms[],
  byRoom: Record<string, Record<string, number>>,
  today: string,
): Omit<RoomSummary, "name">[] {
  const dayIndex = (day: string) => Math.round((Date.parse(today) - Date.parse(day)) / 86_400_000); // 0 = today
  return rooms.map((r) => {
    const window = (from: number, to: number) => {
      const days = r.days.filter((d) => {
        const i = dayIndex(d.day);
        return i >= from && i < to;
      });
      if (days.length === 0) return { mean: null, norm: null };
      const sum = days.reduce((s, d) => s + (byRoom[r.area_id][d.day] ?? 0), 0);
      const deg = days.reduce((s, d) => s + d.degree_h, 0);
      return { mean: sum / days.length, norm: deg > 0 ? (sum / deg) * 100 : null };
    };
    // Today is incomplete: compare the 7 full days before it with the 7 before those
    const recent = window(1, 8);
    const previous = window(8, 15);
    return {
      area_id: r.area_id,
      recent: recent.mean,
      previous: previous.mean,
      recentNorm: recent.norm,
      previousNorm: previous.norm,
    };
  });
}
