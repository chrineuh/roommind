import { describe, expect, test } from "vitest";
import { KWH_PER_LITRE, localDay, oilPerDay, roomEnergy, summarize } from "./heating-energy";

const at = (y: number, m: number, d: number, h = 0, min = 0) =>
  new Date(y, m - 1, d, h, min).getTime();
const pt = (ts: number, state: string) => ({ ts, state });

describe("oilPerDay", () => {
  test("meter increases per local day, refills ignored", () => {
    const oil = [
      pt(at(2026, 12, 1, 6), "100"),
      pt(at(2026, 12, 1, 20), "104"),
      pt(at(2026, 12, 2, 8), "90"), // refill / reset
      pt(at(2026, 12, 2, 20), "93"),
    ];
    expect(oilPerDay(oil, undefined, 0, 0, Date.now())).toEqual({
      "2026-12-01": 4,
      "2026-12-02": 3,
    });
  });

  test("burner runtime × nozzle, split at midnight", () => {
    const burner = [
      pt(at(2026, 12, 1, 23), "on"),
      pt(at(2026, 12, 2, 1), "off"),
      pt(at(2026, 12, 2, 6), "on"),
      pt(at(2026, 12, 2, 6, 30), "off"),
    ];
    const res = oilPerDay(undefined, burner, 2, at(2026, 12, 1), at(2026, 12, 3));
    expect(res["2026-12-01"]).toBeCloseTo(2);
    expect(res["2026-12-02"]).toBeCloseTo(3);
  });

  test("nothing without oil meter or nozzle", () => {
    expect(oilPerDay(undefined, [pt(at(2026, 12, 1, 6), "on")], 0, 0, Date.now())).toEqual({});
  });
});

describe("roomEnergy", () => {
  const rooms = [
    {
      area_id: "a",
      name: "",
      days: [{ day: "2026-12-01", load_h: 3, degree_h: 100, outdoor_avg: 2 }],
    },
    {
      area_id: "b",
      name: "",
      days: [{ day: "2026-12-01", load_h: 1, degree_h: 100, outdoor_avg: 2 }],
    },
  ];

  test("oil of the day shared by full-load hours", () => {
    const { unit, byRoom } = roomEnergy(rooms, { "2026-12-01": 4 });
    expect(unit).toBe("kwh");
    expect(byRoom.a["2026-12-01"]).toBeCloseTo(3 * KWH_PER_LITRE);
    expect(byRoom.b["2026-12-01"]).toBeCloseTo(1 * KWH_PER_LITRE);
  });

  test("full-load hours without oil data", () => {
    const { unit, byRoom } = roomEnergy(rooms, {});
    expect(unit).toBe("h");
    expect(byRoom.a["2026-12-01"]).toBe(3);
  });
});

describe("summarize", () => {
  test("last 7 full days against the 7 before, also per Kelvin-hour", () => {
    const today = "2026-12-20";
    const day = (n: number) => localDay(Date.parse(today) - n * 86_400_000 + 12 * 3_600_000);
    const days = [];
    for (let n = 1; n <= 14; n++) {
      // recent week: 2 h/day at 100 Kh; week before: 4 h/day at 100 Kh
      days.push({ day: day(n), load_h: n <= 7 ? 2 : 4, degree_h: 100, outdoor_avg: 0 });
    }
    days.push({ day: day(0), load_h: 99, degree_h: 1, outdoor_avg: 0 }); // today: ignored
    const rooms = [{ area_id: "a", name: "", days }];
    const { byRoom } = roomEnergy(rooms, {});
    const [s] = summarize(rooms, byRoom, today);
    expect(s.recent).toBeCloseTo(2);
    expect(s.previous).toBeCloseTo(4);
    expect(s.recentNorm).toBeCloseTo(2);
    expect(s.previousNorm).toBeCloseTo(4);
  });

  test("no data gives nulls", () => {
    const rooms = [{ area_id: "a", name: "", days: [] }];
    const [s] = summarize(rooms, { a: {} }, "2026-12-20");
    expect(s.recent).toBeNull();
    expect(s.previousNorm).toBeNull();
  });
});
