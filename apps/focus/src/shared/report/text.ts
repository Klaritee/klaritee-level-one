/**
 * Text helpers shared by every contract report. Each is pure
 * and independent of locale and time zone, so a report renders to the same
 * bytes on any server or browser.
 */

/** Escape text for HTML element bodies and attribute values. */
export function escapeHtml(value: string | number): string {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** A count with comma grouping, such as "4,748". Never Intl or the reader's locale. */
export function formatCount(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** "2026-12-02T…" becomes "December 2, 2026". Anything unparseable is returned as given, never a made-up date. */
export function longDate(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split("-");
  const month = MONTHS[Number(m) - 1];
  return month && y && d ? `${month} ${Number(d)}, ${y}` : iso;
}

/**
 * A CSS string literal for generated content, such as a running page footer.
 * It sits inside a <style> element and may include text a person typed, so
 * angle brackets are written as CSS escapes and can never close that element.
 */
export function cssString(value: string): string {
  return JSON.stringify(value).replace(/</g, "\\3C ").replace(/>/g, "\\3E ");
}
