import { describe, expect, it } from "vitest";
import { DEFAULT_LOCATION } from "../src/lib/location";
import {
  computeZmanim,
  getShabbatEndTime,
  type ZmanId,
} from "../src/lib/zmanim-service";

const CALJ_PARIS_LOCATION = {
  ...DEFAULT_LOCATION,
  latitude: 48.8566,
  longitude: 2.3522,
  elevation: 0,
};

function timeFor(
  date: Date,
  liturgy: "sefarade" | "ashkenaze",
  id: ZmanId
): string {
  const entry = computeZmanim(date, CALJ_PARIS_LOCATION, liturgy).find(
    (zman) => zman.id === id
  );
  if (!entry) throw new Error(`Missing ${id} for ${date.toDateString()}`);
  return entry.timeLabel;
}

function minutes(time: string): number {
  const [hours, mins] = time.split(":").map(Number);
  return hours * 60 + mins;
}

function expectNear(actual: string, expected: string, toleranceMinutes = 1): void {
  const difference = Math.abs(minutes(actual) - minutes(expected));
  expect(
    difference,
    `${actual} differs from ${expected} by ${difference} minute(s)`
  ).toBeLessThanOrEqual(toleranceMinutes);
}

describe("zmanim methods and Shabbat end", () => {
  it("matches the distinct Rav Ovadia and Rav Posen dawn calculations", () => {
    const parisDate = new Date(2026, 10, 30, 12);

    expectNear(timeFor(parisDate, "ashkenaze", "alot"), "06:39");
    expectNear(timeFor(parisDate, "sefarade", "alot"), "07:30");
    expectNear(timeFor(parisDate, "ashkenaze", "misheyakir"), "07:12");
    expectNear(timeFor(parisDate, "sefarade", "misheyakir"), "07:34");
  });

  it("uses each selected method's boundaries for the M'A Shema deadline", () => {
    const parisDate = new Date(2026, 10, 30, 12);

    expectNear(timeFor(parisDate, "ashkenaze", "sofZmanShma"), "09:39");
    expectNear(timeFor(parisDate, "sefarade", "sofZmanShma"), "09:39");
  });

  it("does not apply location elevation to CalJ-compatible zmanim", () => {
    const parisDate = new Date(2026, 10, 30, 12);
    const elevatedLocation = { ...CALJ_PARIS_LOCATION, elevation: 250 };

    expect(
      computeZmanim(parisDate, elevatedLocation, "sefarade").map(
        ({ id, timeLabel }) => [id, timeLabel]
      )
    ).toEqual(
      computeZmanim(parisDate, CALJ_PARIS_LOCATION, "sefarade").map(
        ({ id, timeLabel }) => [id, timeLabel]
      )
    );
  });

  it("uses the distinct 8.5-degree Shabbat-end time", () => {
    const shabbatDate = new Date(2026, 11, 5, 12);
    const time = getShabbatEndTime(shabbatDate, DEFAULT_LOCATION);

    expect(time?.setZone(DEFAULT_LOCATION.timeZone).toFormat("HH:mm")).toBe(
      "17:49"
    );
  });
});
