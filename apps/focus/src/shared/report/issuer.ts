/**
 * The issuer every report is published under.
 *
 * Reports are white-label: a firm types its own name and every report, file
 * name and Word comment carries it. With no name given, reports are issued by
 * Klaritee. Every contract report resolves the issuer here, so reports can
 * never disagree on the default, the file name slug or the comment initials.
 */

export const DEFAULT_REPORT_ISSUER = "Klaritee";

/** The name to print. Surrounding space is a typing accident, and an empty name means Klaritee. */
export function resolveIssuerName(name?: string): string {
  return name?.trim() || DEFAULT_REPORT_ISSUER;
}

/** A file-name-safe form of the issuer, such as "ashcombe-lane-whitford-llp". */
export function issuerSlug(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "report"
  );
}

/**
 * Two letters for a Word comment's initials. The first letters of the first
 * two words, or the first two letters of a one-word name: "Klaritee" gives
 * "KL", "Ashcombe, Lane & Whitford LLP" gives "AL".
 */
export function issuerInitials(name: string): string {
  const words = name
    .split(/\s+/)
    .map((word) => word.replace(/[^A-Za-z]/g, ""))
    .filter(Boolean);
  const letters = words.length > 1 ? words[0]!.charAt(0) + words[1]!.charAt(0) : (words[0] ?? "").slice(0, 2);
  return letters.toUpperCase() || "KL";
}
