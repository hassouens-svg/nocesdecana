import type { WeddingData } from "./types";

const pad = (n: number) => String(n).padStart(2, "0");
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");

/** Builds an .ics calendar file for the wedding day (local time in the wedding timezone). */
export function buildIcs(d: WeddingData, now = new Date()): string | null {
  if (!d.wedding_date) return null;
  const m = d.wedding_date.match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/);
  if (!m) return null;
  const [, y, mo, da, hh, mi] = m;
  const stamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}00Z`;
  const title = `Mariage de ${d.bride_name} & ${d.groom_name}`;
  const place = d.ceremony ? `${d.ceremony.name}, ${d.ceremony.address}` : d.reception ? `${d.reception.name}, ${d.reception.address}` : "";
  let start: string, end: string;
  if (hh) {
    const s = new Date(Date.UTC(+y, +mo - 1, +da, +hh, +mi));
    const e = new Date(s.getTime() + 10 * 3600 * 1000);
    const f = (x: Date) => `${x.getUTCFullYear()}${pad(x.getUTCMonth() + 1)}${pad(x.getUTCDate())}T${pad(x.getUTCHours())}${pad(x.getUTCMinutes())}00`;
    start = `DTSTART;TZID=${d.timezone}:${f(s)}`;
    end = `DTEND;TZID=${d.timezone}:${f(e)}`;
  } else {
    const next = new Date(Date.UTC(+y, +mo - 1, +da + 1));
    start = `DTSTART;VALUE=DATE:${y}${mo}${da}`;
    end = `DTEND;VALUE=DATE:${next.getUTCFullYear()}${pad(next.getUTCMonth() + 1)}${pad(next.getUTCDate())}`;
  }
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Noces de Cana//Invitation//FR", "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT", `UID:${d.wedding_id}@nocesdecana.app`, `DTSTAMP:${stamp}`, start, end,
    `SUMMARY:${esc(title)}`, place ? `LOCATION:${esc(place)}` : "", `DESCRIPTION:${esc(d.invitation_message.slice(0, 300))}`,
    "END:VEVENT", "END:VCALENDAR",
  ].filter(Boolean).join("\r\n");
}

export function downloadIcs(d: WeddingData) {
  const ics = buildIcs(d);
  if (!ics) return;
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `mariage-${d.slug}.ics`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Milliseconds until the wedding start (approximation using the visitor's clock). */
export function msUntil(d: WeddingData, now = Date.now()): number | null {
  if (!d.wedding_date) return null;
  const t = new Date(d.wedding_date.length === 10 ? `${d.wedding_date}T00:00` : d.wedding_date).getTime();
  return isNaN(t) ? null : t - now;
}
