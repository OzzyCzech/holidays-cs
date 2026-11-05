import { DateTime } from "luxon";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getDayMeta, getEasterMonday, getGoodFriday, getPublicHoliday, getShopsStatus, isEasterMonday, isEasterSunday, isGoodFriday, isHolySaturday, isPublicHoliday } from "../lib";

/**
 * The Easter checks read a DateTime as the calendar day in its own zone and a
 * JS Date in the process time zone, so a Prague DateTime must give the same
 * answer whichever time zone the process runs in (a server or CI usually runs
 * in UTC).
 */
const timeZones = ["UTC", "Europe/Prague", "America/New_York", "Pacific/Auckland"];

const prague = (iso: string) => DateTime.fromISO(iso, { zone: "Europe/Prague" });

const originalTimeZone = process.env.TZ;

afterAll(() => {
	if (originalTimeZone === undefined) {
		delete process.env.TZ;
	} else {
		process.env.TZ = originalTimeZone;
	}
});

describe.each(timeZones)("process TZ=%s", (timeZone) => {
	beforeAll(() => {
		process.env.TZ = timeZone;
	});

	it("runs in the time zone", () => {
		expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe(timeZone);
	});

	it.each(["2024-04-01T00:30", "2024-04-01T01:30", "2024-04-01T12:00", "2024-04-01T23:30"])("treats %s in Prague as Easter Monday", (iso) => {
		const date = prague(iso);
		expect(isEasterMonday(date)).toBe(true);
		expect(isPublicHoliday(date)).toBe(true);
		expect(getPublicHoliday(date)).toBe("Velikonoční pondělí");
		expect(getShopsStatus(date)).toBe("zavřeno");
		expect(getDayMeta(date).easter?.isEasterMonday).toBe(true);
	});

	it("reads a DateTime in its own zone", () => {
		// Still Easter Sunday in Prague, but Easter Monday in Auckland
		const auckland = DateTime.fromISO("2024-04-01T00:30", { zone: "Pacific/Auckland" });
		expect(isEasterMonday(auckland)).toBe(true);
		expect(isEasterSunday(auckland)).toBe(false);
	});

	it("reads a JS Date in the process time zone", () => {
		expect(isEasterMonday(new Date(2024, 3, 1, 0, 30))).toBe(true);
		expect(isEasterMonday(new Date(2024, 3, 1, 23, 30))).toBe(true);
		expect(isEasterMonday(new Date(2024, 2, 31, 23, 30))).toBe(false);
		expect(isGoodFriday(new Date(2024, 2, 29, 0, 30))).toBe(true);
	});

	it("never treats an invalid date as an Easter day", () => {
		expect(isEasterMonday(DateTime.fromISO("not a date"))).toBe(false);
		expect(isEasterMonday(new Date("not a date"))).toBe(false);
		expect(isPublicHoliday(DateTime.fromISO("not a date"))).toBe(false);
	});

	it("does not move the other Easter days", () => {
		expect(isEasterSunday(prague("2024-03-31T23:30"))).toBe(true);
		expect(isEasterMonday(prague("2024-03-31T23:30"))).toBe(false);
		expect(isHolySaturday(prague("2024-03-30T00:30"))).toBe(true);
		expect(isGoodFriday(prague("2024-03-29T00:30"))).toBe(true);
		expect(isPublicHoliday(prague("2024-03-29T00:30"))).toBe(true);
		expect(isGoodFriday(prague("2024-03-28T23:30"))).toBe(false);
	});

	it("returns Easter days as midnight in Prague", () => {
		expect(getEasterMonday(2024).toISO()).toBe("2024-04-01T00:00:00.000+02:00");
		expect(getGoodFriday(2024).toISO()).toBe("2024-03-29T00:00:00.000+01:00");
	});

	it("recognises its own results for 1900–2299", () => {
		const mismatches: string[] = [];
		for (let year = 1900; year <= 2299; year++) {
			const monday = getEasterMonday(year);
			const friday = getGoodFriday(year);
			if (!isEasterMonday(monday) || isEasterMonday(monday.minus({ days: 1 }))) {
				mismatches.push(`Easter Monday ${monday.toISODate()}`);
			}
			if (!isGoodFriday(friday) || isGoodFriday(friday.plus({ days: 1 }))) {
				mismatches.push(`Good Friday ${friday.toISODate()}`);
			}
		}
		expect(mismatches).toEqual([]);
	});
});
