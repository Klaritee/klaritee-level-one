import type { CSSProperties, ReactNode } from 'react';
import type { FindingFamilyAttribution, RelayHop } from '../../src/verification/runtime/relay/contracts';
import type { SeverityTier } from '../../src/verification/runtime/relay/computeSeverityTier';

/**
 * Shows the engine's finding-family attributions against the submitted text.
 *
 * Every value shown here is read from the engine response. A span is
 * highlighted only when sourceInput.slice(charStart, charEnd) is exactly the
 * excerpt the engine reported. A span that does not reproduce is listed and
 * marked as unverified, and is not highlighted.
 */

type Located = { doctrineId: string; attribution: FindingFamilyAttribution; verified: boolean };

const card: CSSProperties = {
  background: '#121a2b',
  border: '1px solid #243252',
  borderRadius: 12,
  padding: 16,
  marginBottom: 16,
};

const label: CSSProperties = {
  fontSize: 11,
  textTransform: 'uppercase',
  letterSpacing: 1.4,
  color: '#8aa0c9',
  marginBottom: 6,
};

const tierColor: Record<SeverityTier, string> = {
  HARD: '#ff6b81',
  MEDIUM: '#ffd28a',
  SOFT: '#9fc2ff',
};

function colorFor(tier: SeverityTier): string {
  return tierColor[tier];
}

function locate(sourceInput: string, chain: RelayHop[]): Located[] {
  const found: Located[] = [];
  for (const hop of chain) {
    for (const attribution of hop.result.findingFamilyAttributions ?? []) {
      const { charStart, charEnd, excerpt } = attribution.span;
      const verified =
        Number.isInteger(charStart) &&
        Number.isInteger(charEnd) &&
        charStart >= 0 &&
        charEnd <= sourceInput.length &&
        charStart < charEnd &&
        sourceInput.slice(charStart, charEnd) === excerpt;
      found.push({ doctrineId: hop.doctrineId, attribution, verified });
    }
  }
  return found;
}

/** Splits the text at every verified span boundary so overlapping spans stay exact. */
function highlight(sourceInput: string, located: Located[]): ReactNode[] {
  const spans = located.filter((l) => l.verified).map((l) => l.attribution.span);
  const cuts = new Set<number>([0, sourceInput.length]);
  for (const s of spans) {
    cuts.add(s.charStart);
    cuts.add(s.charEnd);
  }
  const points = [...cuts].sort((a, b) => a - b);
  const pieces: ReactNode[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const start = points[i];
    const end = points[i + 1];
    const covering = spans.filter((s) => s.charStart <= start && s.charEnd >= end).length;
    const text = sourceInput.slice(start, end);
    pieces.push(
      covering > 0 ? (
        <mark
          key={start}
          title={`${covering} finding${covering === 1 ? '' : 's'} at characters ${start}-${end}`}
          style={{ background: covering > 1 ? '#5a3a14' : '#3d3216', color: '#fff2d6', borderRadius: 3 }}
        >
          {text}
        </mark>
      ) : (
        <span key={start}>{text}</span>
      ),
    );
  }
  return pieces;
}

export function FindingsPanel({ sourceInput, chain }: { sourceInput: string; chain: RelayHop[] }) {
  const located = locate(sourceInput, chain);
  const unverified = located.filter((l) => !l.verified).length;

  return (
    <section style={card}>
      <div style={label}>Findings in your text</div>
      <p style={{ color: '#c6d3ee', marginTop: 0, fontSize: 14 }}>
        {located.length === 0
          ? 'The engine reported no finding-family attributions for this draft.'
          : `The engine reported ${located.length} finding-family attribution${located.length === 1 ? '' : 's'}. ` +
            `${located.length - unverified} reproduce exactly from their character offsets and are highlighted below.` +
            (unverified > 0 ? ` ${unverified} do not reproduce and are marked unverified.` : '')}
      </p>

      <div
        style={{
          background: '#0c1322',
          border: '1px solid #243252',
          borderRadius: 8,
          padding: 12,
          fontSize: 14,
          lineHeight: 1.7,
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
        }}
      >
        {highlight(sourceInput, located)}
      </div>

      {located.map(({ doctrineId, attribution: a, verified }, index) => (
        <div
          key={`${doctrineId}-${a.reasonCode}-${a.span.charStart}-${index}`}
          style={{ marginTop: 10, borderLeft: `3px solid ${colorFor(a.severityTier)}`, paddingLeft: 10 }}
        >
          <div style={{ fontWeight: 600, fontSize: 14 }}>
            {a.findingFamily}
            {a.findingFamilySubtype !== null ? ` · ${a.findingFamilySubtype}` : ''}{' '}
            <span style={{ color: colorFor(a.severityTier), fontSize: 12 }}>{a.severityTier}</span>
          </div>
          <div style={{ color: '#e8eefc', fontSize: 14, marginTop: 4 }}>{a.sentenceTemplate.sentence}</div>
          <div style={{ color: '#9db0d4', fontSize: 13, marginTop: 4, whiteSpace: 'pre-wrap' }}>
            “{a.span.excerpt}”
          </div>
          <div style={{ color: '#8aa0c9', fontSize: 12, marginTop: 4 }}>
            {doctrineId} · {a.reasonCode} · {a.span.sentenceId} · characters {a.span.charStart}-{a.span.charEnd} ·{' '}
            {a.span.attributionMethod} · variable score {a.severityTierReason.variableScore} ·{' '}
            {a.severityTierReason.evidenceState} · {a.severityTierReason.truthState}
            {verified ? '' : ' · UNVERIFIED: offsets do not reproduce the excerpt'}
          </div>
        </div>
      ))}
    </section>
  );
}
