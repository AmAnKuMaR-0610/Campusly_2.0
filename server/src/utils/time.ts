// Event times are stored in UTC and displayed in IST (BMSCE, Bengaluru).
const TZ = "Asia/Kolkata";

const fields = (d: Date) => {
  const f = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  }).formatToParts(d);
  const g = (t: string) => f.find((p) => p.type === t)!.value;
  return { y: g("year"), m: g("month"), d: g("day"), h: g("hour"), min: g("minute"), s: g("second") };
};

/** "2026-10-24T09:00:00" (IST wall-clock, no offset): same format the frontend mock data used */
export const toLocalIso = (d: Date) => {
  const p = fields(d);
  return `${p.y}-${p.m}-${p.d}T${p.h}:${p.min}:${p.s}`;
};
export const toDateOnly = (d: Date) => toLocalIso(d).slice(0, 10);

const time12 = (d: Date) =>
  new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: true })
    .format(d).toUpperCase();

export const toTimeRange = (s: Date, e: Date) => `${time12(s)} - ${time12(e)}`;

export const toDisplayDate = (d: Date) => ({
  month: new Intl.DateTimeFormat("en-GB", { timeZone: TZ, month: "short" }).format(d).toUpperCase(),
  day: new Intl.DateTimeFormat("en-GB", { timeZone: TZ, day: "2-digit" }).format(d),
});

/** Accepts "2026-10-24T09:00:00" (treated as IST) or a full ISO string with offset/Z */
export const parseIst = (s: string) =>
  /[zZ]|[+-]\d{2}:?\d{2}$/.test(s) ? new Date(s) : new Date(`${s}+05:30`);
