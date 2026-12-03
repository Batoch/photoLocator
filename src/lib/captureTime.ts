/**
 * When a photo was taken. EXIF stores the camera's clock time ("2024:07:14 15:30:00") without a
 * time zone; the moment itself is worked out from, in order: the offset saved by recent cameras
 * and phones (OffsetTimeOriginal), the time zone of the place (with its summer time rules), or
 * the UTC time of the GPS fix. GPS times come last: many devices write the time of an older fix,
 * or even their local time, which would shift the result by an hour or more.
 */
export interface CaptureTime {
  /** The camera's clock time, stored in the UTC fields of a Date (only the fields matter). */
  wall: Date;
  /** The actual moment, when the offset or the time zone is known. */
  instant?: Date;
  /** IANA time zone of the place the photo was taken, from its coordinates. */
  timeZone?: string;
  /** Offset of the camera's clock from UTC, in minutes, when it doesn't come from `timeZone`. */
  offsetMinutes?: number;
}

export interface CaptureTimeInput {
  /** "2024:07:14 15:30:00" (DateTimeOriginal). */
  dateTime: string;
  /** "+02:00" (OffsetTimeOriginal). */
  offset?: string;
  /** "2024:07:14" and "13:30:00": UTC time of the GPS fix. */
  gpsDate?: string;
  gpsTime?: string;
  /** IANA time zone of the place (see `timeZoneAt` in exif.ts). */
  timeZone?: string;
}

const MINUTE = 60_000;
const MAX_OFFSET = 14 * 60;

/** "2024:07:14 15:30:00" → the clock fields in a UTC Date. */
export function parseWallClock(value: string): Date | undefined {
  const m = /^(\d{4})[:-](\d{2})[:-](\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(value.trim());
  if (!m) return undefined;
  const [, y, mo, d, h = "0", mi = "0", s = "0"] = m;
  // Cameras without a set clock write "0000:00:00 00:00:00".
  if (+y < 1900 || +mo < 1 || +mo > 12 || +d < 1 || +d > 31 || +h > 23 || +mi > 59 || +s > 60) return undefined;
  const date = new Date(Date.UTC(+y, +mo - 1, +d, +h, +mi, +s));
  return date.getUTCDate() === +d ? date : undefined;
}

/** "+02:00", "-0530", "Z" → minutes east of UTC. */
export function parseOffset(value: string | undefined): number | undefined {
  const m = /^\s*(?:(Z)|([+-])(\d{2}):?(\d{2}))\s*$/.exec(value ?? "");
  if (!m) return undefined;
  if (m[1]) return 0;
  const minutes = (m[2] === "-" ? -1 : 1) * (+m[3] * 60 + +m[4]);
  return Math.abs(minutes) <= MAX_OFFSET ? minutes : undefined;
}

/** Offset of the camera clock from the GPS UTC time, rounded to 15 minutes (the GPS fix is a bit older). */
function offsetFromGps(wall: Date, gpsDate?: string, gpsTime?: string): number | undefined {
  if (!gpsDate || !gpsTime) return undefined;
  const utc = parseWallClock(`${gpsDate} ${gpsTime}`);
  if (!utc) return undefined;
  const minutes = Math.round((wall.getTime() - utc.getTime()) / MINUTE / 15) * 15;
  return Math.abs(minutes) <= MAX_OFFSET ? minutes : undefined;
}

const offsetFormats = new Map<string, Intl.DateTimeFormat>();

/** Offset of `timeZone` from UTC at a moment, in minutes. */
export function zoneOffset(instant: Date, timeZone: string): number {
  let format = offsetFormats.get(timeZone);
  if (!format) {
    format = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    });
    offsetFormats.set(timeZone, format);
  }
  const p = Object.fromEntries(format.formatToParts(instant).map((part) => [part.type, part.value]));
  const local = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
  return Math.round((local - Math.floor(instant.getTime() / 1000) * 1000) / MINUTE);
}

/** The moment at which the clocks of `timeZone` showed `wall`. */
export function wallToInstant(wall: Date, timeZone: string): Date {
  const guess = wall.getTime() - zoneOffset(wall, timeZone) * MINUTE;
  // Around a DST change the offset at the guess can differ from the one at the wall time.
  return new Date(wall.getTime() - zoneOffset(new Date(guess), timeZone) * MINUTE);
}

export function captureTime({
  dateTime,
  offset,
  gpsDate,
  gpsTime,
  timeZone,
}: CaptureTimeInput): CaptureTime | undefined {
  const wall = parseWallClock(dateTime);
  if (!wall) return undefined;
  const fileOffset = parseOffset(offset);
  if (fileOffset !== undefined) {
    return {
      wall,
      instant: new Date(wall.getTime() - fileOffset * MINUTE),
      timeZone,
      offsetMinutes: timeZone ? undefined : fileOffset,
    };
  }
  if (timeZone) return { wall, instant: wallToInstant(wall, timeZone), timeZone };
  const gpsOffset = offsetFromGps(wall, gpsDate, gpsTime);
  if (gpsOffset === undefined) return { wall };
  return { wall, instant: new Date(wall.getTime() - gpsOffset * MINUTE), offsetMinutes: gpsOffset };
}

/** For sorting photos chronologically (the clock time when the moment is unknown). */
export function sortTime(time: CaptureTime): number {
  return (time.instant ?? time.wall).getTime();
}

const DATE: Intl.DateTimeFormatOptions = { year: "numeric", month: "long", day: "numeric" };
const TIME: Intl.DateTimeFormatOptions = { hour: "2-digit", minute: "2-digit" };

function offsetLabel(minutes: number): string {
  if (minutes === 0) return "UTC";
  const abs = Math.abs(minutes);
  const m = abs % 60;
  return `UTC${minutes < 0 ? "−" : "+"}${Math.floor(abs / 60)}${m ? `:${String(m).padStart(2, "0")}` : ""}`;
}

function dayKey(date: Date, timeZone: string | undefined): string {
  return date.toLocaleDateString("en-CA", { timeZone });
}

export interface FormattedCaptureTime {
  /** Date and time where the photo was taken, with its UTC offset when known. */
  place: string;
  /** The same moment on this device's clock, when it differs. */
  yours?: string;
}

/**
 * @param localZone this device's time zone (the system's by default; set by tests).
 */
export function formatCaptureTime(time: CaptureTime, locale: string, localZone?: string): FormattedCaptureTime {
  const { wall, instant, timeZone } = time;
  let place: string;
  let placeOffset: number | undefined;
  if (instant && timeZone) {
    place = instant.toLocaleString(locale, { ...DATE, ...TIME, timeZone, timeZoneName: "shortOffset" });
    placeOffset = zoneOffset(instant, timeZone);
  } else {
    // Offset only (no location), or nothing known: the camera's clock as is.
    place = wall.toLocaleString(locale, { ...DATE, ...TIME, timeZone: "UTC" });
    placeOffset = time.offsetMinutes;
    if (placeOffset !== undefined) place += ` ${offsetLabel(placeOffset)}`;
  }
  if (!instant) return { place };

  const ownZone = localZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (placeOffset === zoneOffset(instant, ownZone)) return { place };
  const placeDay = timeZone ? dayKey(instant, timeZone) : dayKey(wall, "UTC");
  const ownDay = dayKey(instant, ownZone);
  const options: Intl.DateTimeFormatOptions =
    placeDay === ownDay
      ? TIME
      : placeDay.slice(0, 4) === ownDay.slice(0, 4)
        ? { month: "long", day: "numeric", ...TIME }
        : { ...DATE, ...TIME };
  return {
    place,
    yours: instant.toLocaleString(locale, { ...options, timeZone: ownZone, timeZoneName: "shortOffset" }),
  };
}
