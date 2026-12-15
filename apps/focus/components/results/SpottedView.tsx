// Spotted: an index of every recognized term, read by area.
//
// A second presentation of the same term grouping the Brief view uses. It adds
// no detection, parsing or mapping. From the groups it is handed it derives
// only ordering and totals: the most frequent terms, and each area's terms with
// its share of all occurrences.

import styles from "./SpottedView.module.css";

/** What Spotted needs from a term group. */
export type SpottedItem = {
  groupId: string;
  canonicalTerm: string;
  occurrenceCount: number;
  /** The display label of the area the engine assigned this term to. */
  category: string;
};

type Area = { label: string; terms: SpottedItem[]; occurrences: number };

const MOST_FREQUENT = 8;

/** Most occurrences first. Ties fall back to the term itself, by code point, so the order never varies. */
function byFrequency(a: SpottedItem, b: SpottedItem): number {
  if (b.occurrenceCount !== a.occurrenceCount) return b.occurrenceCount - a.occurrenceCount;
  return a.canonicalTerm < b.canonicalTerm ? -1 : a.canonicalTerm > b.canonicalTerm ? 1 : 0;
}

function areasOf(groups: readonly SpottedItem[]): Area[] {
  const byLabel = new Map<string, Area>();
  for (const group of groups) {
    const area = byLabel.get(group.category) ?? { label: group.category, terms: [], occurrences: 0 };
    area.terms.push(group);
    area.occurrences += group.occurrenceCount;
    byLabel.set(group.category, area);
  }
  for (const area of byLabel.values()) area.terms.sort(byFrequency);
  return [...byLabel.values()].sort((a, b) =>
    b.occurrences !== a.occurrences ? b.occurrences - a.occurrences : a.label < b.label ? -1 : 1,
  );
}

const count = (value: number) => value.toLocaleString("en-US");
const plural = (value: number, one: string, many: string) => `${count(value)} ${value === 1 ? one : many}`;

export function SpottedView({ groups }: { groups: readonly SpottedItem[] }) {
  if (groups.length === 0) {
    return (
      <section className={styles.empty} aria-label="Spotted">
        <p>No recognized terms in this text.</p>
      </section>
    );
  }

  const total = groups.reduce((sum, group) => sum + group.occurrenceCount, 0);
  const areas = areasOf(groups);
  const frequent = [...groups].sort(byFrequency).slice(0, MOST_FREQUENT);
  const peak = frequent[0]!.occurrenceCount;

  return (
    <section className={styles.spotted} aria-label="Spotted">
      <header className={styles.overview}>
        <dl className={styles.figures}>
          <div>
            <dt>Distinct terms</dt>
            <dd>{count(groups.length)}</dd>
          </div>
          <div>
            <dt>Occurrences</dt>
            <dd>{count(total)}</dd>
          </div>
          <div>
            <dt>Areas reached</dt>
            <dd>{count(areas.length)}</dd>
          </div>
        </dl>

        <div className={styles.frequent}>
          <h2 className={styles.heading}>Most frequent</h2>
          <ol className={styles.frequentList}>
            {frequent.map((group) => (
              <li key={group.groupId}>
                <span className={styles.frequentTerm}>{group.canonicalTerm}</span>
                <span className={styles.frequentBar} aria-hidden="true">
                  <i style={{ width: `${(group.occurrenceCount / peak) * 100}%` }} />
                </span>
                <span className={styles.frequentCount}>{count(group.occurrenceCount)}</span>
              </li>
            ))}
          </ol>
        </div>
      </header>

      <h2 className={`${styles.heading} ${styles.areasHeading}`}>By area</h2>
      <div className={styles.areas}>
        {areas.map((area) => {
          const share = (area.occurrences / total) * 100;
          return (
            <section key={area.label} className={styles.area} aria-label={area.label}>
              <header className={styles.areaHead}>
                <h3>{area.label}</h3>
                <p>
                  {plural(area.terms.length, "term", "terms")} · {plural(area.occurrences, "occurrence", "occurrences")}
                  <span className={styles.share}>{share < 1 ? "<1" : Math.round(share)}%</span>
                </p>
                <span className={styles.shareBar} aria-hidden="true">
                  <i style={{ width: `${share}%` }} />
                </span>
              </header>
              <ul className={styles.index}>
                {area.terms.map((term) => (
                  <li key={term.groupId}>
                    {term.canonicalTerm}
                    <span className={styles.indexCount}>{count(term.occurrenceCount)}</span>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </section>
  );
}

export default SpottedView;
