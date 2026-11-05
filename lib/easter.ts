import * as EasterDate from "easter-date";
import { DateTime, Interval } from "luxon";

/** Easter days are Czech holidays, so they are returned as days in Prague. */
const zone = "Europe/Prague";

/**
 * Returns midnight in Prague of a calendar day from easter-date.
 * @param date
 */
function toPragueDate(date: EasterDate.PlainDateLike): DateTime {
	return DateTime.fromObject(date, { zone });
}

/**
 * Checks the calendar day of `date` with an easter-date check. A `DateTime` is
 * read in its own zone, a `Date` in the process time zone. An invalid date is
 * never an Easter day.
 * @param date
 * @param check
 */
function isDay(date: DateTime | Date, check: (day: EasterDate.PlainDateLike) => boolean): boolean {
	const { year, month, day, isValid } = date instanceof Date ? DateTime.fromJSDate(date) : date;
	return isValid && check({ year, month, day });
}

/**
 * Returns the date of Easter Monday for a given year.
 * @param year
 */
export function getEasterMonday(year: number): DateTime {
	return toPragueDate(EasterDate.getEasterMondayPlainDate(year));
}

/**
 * Returns true if the given date is Easter Monday.
 * @param date
 */
export function isEasterMonday(date: DateTime | Date): boolean {
	return isDay(date, EasterDate.isEasterMonday);
}

/**
 * Returns the date of Easter for a given year.
 * Function is an alias for getEasterSunday() function
 * @param year
 */
export function getEaster(year: number): DateTime {
	return toPragueDate(EasterDate.getEasterPlainDate(year));
}

/**
 * Returns the date of Easter for a given year.
 * @param year
 */
export function getEasterSunday(year: number): DateTime {
	return getEaster(year);
}

/**
 * Returns true if the given date is Easter Sunday.
 * @param date
 */
export function isEasterSunday(date: DateTime | Date): boolean {
	return isDay(date, EasterDate.isEasterSunday);
}

/**
 * Returns the date of Holy Saturday for a given year.
 * @param year
 */
export function getHolySaturday(year: number): DateTime {
	return toPragueDate(EasterDate.getHolySaturdayPlainDate(year));
}

/**
 * Returns true if the given date is Holy Saturday.
 * @param date
 */
export function isHolySaturday(date: DateTime | Date): boolean {
	return isDay(date, EasterDate.isHolySaturday);
}

/**
 * Returns the date of Good Friday for a given year.
 * @param year
 */
export function getGoodFriday(year: number): DateTime {
	return toPragueDate(EasterDate.getGoodFridayPlainDate(year));
}

/**
 * Returns true if the given date is Good Friday.
 * @param date
 */
export function isGoodFriday(date: DateTime | Date): boolean {
	return isDay(date, EasterDate.isGoodFriday);
}

/**
 * Return the Interval of Holly Week for a given year.
 *
 * @param year
 */
export function getHollyWeekInterval(year: number): Interval {
	const easter = getEaster(year);

	return Interval.fromDateTimes(
		easter.minus({ days: 7 }), // Palm Sunday
		easter.plus({ days: 1 }), // Easter Monday
	);
}

/**
 * Returns true if the given date is part of Holy Week.
 * @param date
 */
export function isHolyWeek(date: DateTime | Date): boolean {
	date = (date instanceof Date ? DateTime.fromJSDate(date) : date).setZone("Europe/Prague").startOf("day");
	const interval = getHollyWeekInterval(date.year);
	if (!interval.isValid) {
		return false;
	}

	return interval.start && interval.end ? interval.start <= date && date <= interval.end : false;
}

/**
 * Names of the days in Holy Week.
 */
const names: Record<string, string> = {
	"-7": "Květná neděle",
	"-6": "Modré pondělí",
	"-5": "Šedivé úterý",
	"-4": "Škaredá středa",
	"-3": "Zelený čtvrtek",
	"-2": "Velký pátek",
	"-1": "Bílá sobota",
	"0": "Velikonoční neděle",
	"1": "Velikonoční pondělí",
};

/**
 * Returns the name of the day for the given date in Holy Week.
 * @param date
 */
export function getEasterDayName(date: DateTime | Date): string | undefined {
	date = (date instanceof Date ? DateTime.fromJSDate(date) : date).setZone("Europe/Prague").startOf("day");
	if (isHolyWeek(date)) {
		const easter = getEaster(date.year).setZone("Europe/Prague").startOf("day");
		const index = date.diff(easter, "days").as("days");
		return names[index] ?? undefined;
	}

	return undefined;
}
