import { describe, expect, it } from "vitest";
import { Festival } from "../src/lib/calj-jdates/src/Festival";
import { GDate } from "../src/lib/calj-jdates/src/GDate";
import { HDate, HDateMonth } from "../src/lib/calj-jdates/src/HDate";
import { ParashaScheme } from "../src/lib/calj-jdates/src/ParashaScheme";
import { getOmerDay } from "../src/lib/omer";
import { isRoshChodeshStart } from "../src/lib/calendar-date";

function toCivilDate(date: HDate): Date {
  const gregorian = GDate.make(date);
  return new Date(
    gregorian.getYear(),
    gregorian.getMonth() - 1,
    gregorian.getDay(),
    12
  );
}

describe("Hebrew calendar event boundaries", () => {
  it("uses only the first day as the anchor for a two-day Rosh Chodesh", () => {
    const firstOfCheshvan = HDate.make(1, HDateMonth.CHESHVAN, 5786);
    const firstDayOfRoshChodesh = firstOfCheshvan.plus(-1);

    expect(firstDayOfRoshChodesh.getDay()).toBe(30);
    expect(isRoshChodeshStart(toCivilDate(firstDayOfRoshChodesh))).toBe(true);
    expect(isRoshChodeshStart(toCivilDate(firstOfCheshvan))).toBe(false);
  });

  it("recognizes the first day of a one-day Rosh Chodesh", () => {
    const firstOfAv = HDate.make(1, HDateMonth.AV, 5786);

    expect(firstOfAv.plus(-1).getDay()).toBe(29);
    expect(isRoshChodeshStart(toCivilDate(firstOfAv))).toBe(true);
  });

  it("keeps the Omer calculation correct after resolving Yom Kippur", () => {
    Festival.yomKippur(5788);
    const pesachDate = GDate.make(HDate.make(16, HDateMonth.NISSAN, 5788));

    expect(getOmerDay(pesachDate, ParashaScheme.ISRAEL)).toBe(1);
  });
});
