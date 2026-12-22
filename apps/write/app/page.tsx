'use client';

import { useState, type FormEvent, type CSSProperties } from 'react';
import type { WriteAnalyzeResponse } from '../src/application/handleWriteAnalyze';
import { FindingsPanel } from '../components/write/FindingsPanel';
import { readPath } from '../components/write/readPath';

const container: CSSProperties = {
  maxWidth: 1100,
  margin: '0 auto',
  padding: '32px 20px',
};

const card: CSSProperties = {
  background: '#121a2b',
  border: '1px solid #243252',
  borderRadius: 12,
  padding: 16,
  marginBottom: 16,
};

const subcard: CSSProperties = {
  background: '#0c1322',
  border: '1px solid #243252',
  borderRadius: 10,
  padding: 12,
  marginTop: 10,
};

const label: CSSProperties = {
  fontSize: 11,
  textTransform: 'uppercase',
  letterSpacing: 1.4,
  color: '#8aa0c9',
  marginBottom: 6,
};

const pill: CSSProperties = {
  display: 'inline-block',
  padding: '3px 10px',
  borderRadius: 999,
  border: '1px solid #3f5f95',
  fontSize: 12,
  marginRight: 6,
  marginBottom: 6,
};

const mono: CSSProperties = {
  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
  fontSize: 12,
  whiteSpace: 'pre-wrap',
  wordBreak: 'break-word',
};

function Json({ value }: { value: unknown }) {
  return (
    <pre style={{ ...mono, background: '#0a1120', border: '1px solid #243252', borderRadius: 8, padding: 10, overflow: 'auto', maxHeight: 360 }}>
      {JSON.stringify(value, null, 2)}
    </pre>
  );
}

function KV({ k, v }: { k: string; v: unknown }) {
  return (
    <div style={{ display: 'flex', gap: 10, padding: '4px 0', borderBottom: '1px dashed #1e2a47' }}>
      <div style={{ color: '#8aa0c9', minWidth: 220, fontSize: 13 }}>{k}</div>
      <div style={{ color: '#e8eefc', fontSize: 13, wordBreak: 'break-all' }}>{String(v)}</div>
    </div>
  );
}

export default function WriteWorkspacePage() {
  const [text, setText] = useState('');
  const [result, setResult] = useState<WriteAnalyzeResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [transportError, setTransportError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!text.trim() || loading) return;

    setLoading(true);
    setTransportError(null);
    setResult(null);

    try {
      const res = await fetch('/api/write-analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      let parsed: unknown = null;
      try {
        parsed = await res.json();
      } catch {
        throw new Error(`Engine returned non-JSON (HTTP ${res.status}).`);
      }
      setResult(parsed as WriteAnalyzeResponse);
    } catch (err) {
      setTransportError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={container}>
      <header style={{ marginBottom: 20 }}>
        <div style={label}>Klaritee Writing Engine</div>
        <h1 style={{ margin: '4px 0 0 0', fontSize: 28, fontWeight: 600 }}>Write Analyze</h1>
        <p style={{ color: '#9db0d4', marginTop: 6, fontSize: 14 }}>
          Paste a draft. The engine returns the full write-analyze response; this page renders exactly what it got back.
        </p>
      </header>

      <section style={card}>
        <form onSubmit={submit}>
          <div style={label}>Draft text</div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Type or paste the draft to analyze…"
            style={{
              width: '100%',
              minHeight: 200,
              background: '#0c1322',
              color: '#e8eefc',
              border: '1px solid #29406e',
              borderRadius: 8,
              padding: 12,
              fontSize: 14,
              lineHeight: 1.5,
              resize: 'vertical',
              boxSizing: 'border-box',
            }}
          />
          <div style={{ marginTop: 10, display: 'flex', gap: 8 }}>
            <button
              type="submit"
              disabled={loading || !text.trim()}
              style={{
                background: '#1a2742',
                color: '#fff',
                border: '1px solid #3f5f95',
                padding: '8px 14px',
                borderRadius: 8,
                fontWeight: 600,
                cursor: loading || !text.trim() ? 'not-allowed' : 'pointer',
                opacity: loading || !text.trim() ? 0.6 : 1,
              }}
            >
              {loading ? 'Analyzing…' : 'Run write-analyze'}
            </button>
            <button
              type="button"
              onClick={() => {
                setText('');
                setResult(null);
                setTransportError(null);
              }}
              style={{
                background: 'transparent',
                color: '#c6d3ee',
                border: '1px solid #3f5f95',
                padding: '8px 14px',
                borderRadius: 8,
                cursor: 'pointer',
              }}
            >
              Clear
            </button>
          </div>
        </form>

        {transportError ? (
          <div style={{ marginTop: 12, background: '#3a1620', border: '1px solid #6b2838', color: '#ffc9d1', padding: 10, borderRadius: 8, fontSize: 13 }}>
            {transportError}
          </div>
        ) : null}
      </section>

      {result ? <Result response={result} /> : null}
    </main>
  );
}

function Result({ response }: { response: WriteAnalyzeResponse }) {
  if (!response.success) {
    return (
      <section style={{ ...card, borderColor: '#6b2838', background: '#1e1016' }}>
        <div style={{ ...label, color: '#ff9eab' }}>Engine error</div>
        <h2 style={{ margin: '4px 0 0 0', fontSize: 20 }}>Write analysis could not be completed</h2>
        <p style={{ marginTop: 8, color: '#ffc9d1' }}>{response.error}</p>
      </section>
    );
  }

  if (response.claimability === 'NON_CLAIMABLE') {
    const d = response.claimabilityDecision;
    const r = response.claimabilityReceipt;
    return (
      <section style={card}>
        <div style={{ ...label, color: '#ffd28a' }}>Non-claimable</div>
        <h2 style={{ margin: '4px 0 0 0', fontSize: 22 }}>Engine returned a non-claimable result</h2>
        <p style={{ color: '#c6d3ee', marginTop: 6 }}>{d.explanation}</p>

        <div style={subcard}>
          <div style={label}>Reason codes</div>
          <div>{d.reasonCodes.map((c) => <span key={c} style={pill}>{c}</span>)}</div>
        </div>

        <div style={subcard}>
          <div style={label}>Classifier metrics</div>
          <KV k="normalizedLength" v={d.metrics.normalizedLength} />
          <KV k="tokenCount" v={d.metrics.tokenCount} />
          <KV k="alphaTokenCount" v={d.metrics.alphaTokenCount} />
          <KV k="uniqueAlphaTokenCount" v={d.metrics.uniqueAlphaTokenCount} />
          <KV k="clauseCount" v={d.metrics.clauseCount} />
          <KV k="meaningfulCharacterCount" v={d.metrics.meaningfulCharacterCount} />
          <KV k="hasTerminalPunctuation" v={d.metrics.hasTerminalPunctuation} />
          <KV k="hasSubjectActionStructure" v={d.metrics.hasSubjectActionStructure} />
          <KV k="isAcknowledgmentOnly" v={d.metrics.isAcknowledgmentOnly} />
          <KV k="isFragmentOnly" v={d.metrics.isFragmentOnly} />
          <KV k="classifierVersion" v={d.classifierVersion} />
        </div>

        <div style={subcard}>
          <div style={label}>Span attribution</div>
          <KV k="state" v={response.spanAttribution.state} />
          <KV k="label" v={response.spanAttribution.label} />
        </div>

        <div style={subcard}>
          <div style={label}>Claimability receipt</div>
          <KV k="sourceInputHash" v={r.sourceInputHash} />
          <KV k="claimabilityReceiptHash" v={r.claimabilityReceiptHash} />
          <KV k="state" v={r.state} />
          <KV k="classifierVersion" v={r.classifierVersion} />
          <KV k="reasonCodes" v={r.reasonCodes.join(', ')} />
        </div>

        <div style={subcard}>
          <div style={label}>engineVersion / contractVersion</div>
          <KV k="engineVersion" v={response.engineVersion} />
          <KV k="contractVersion" v={response.contractVersion} />
        </div>
      </section>
    );
  }

  // CLAIMABLE
  const { data, sentences, sentenceReceipt, spanAttribution, engineVersion, contractVersion } = response;

  return (
    <section>
      <section style={card}>
        <div style={label}>Hero verdict</div>
        <h2 style={{ margin: '4px 0 0 0', fontSize: 22 }}>{sentences.heroVerdict.sentence}</h2>
        <div style={{ marginTop: 8 }}>
          <span style={pill}>engine {engineVersion}</span>
          <span style={pill}>contract {contractVersion}</span>
          <span style={pill}>deterministic: {String(data.deterministic)}</span>
          <span style={pill}>replay: {String(data.replayVerification.passed)}</span>
        </div>
      </section>

      <section style={card}>
        <div style={label}>Supporting sentences</div>
        <div style={subcard}>
          <div style={label}>Spot on</div>
          <div>{sentences.spotOn.sentence}</div>
        </div>
        <div style={subcard}>
          <div style={label}>Effort check</div>
          <div>{sentences.effortCheck.sentence}</div>
        </div>
        <div style={subcard}>
          <div style={label}>Worth adjusting</div>
          <div>{sentences.worthAdjusting.sentence}</div>
        </div>
      </section>

      <section style={card}>
        <div style={label}>At a glance</div>
        <p style={{ color: '#c6d3ee' }}>{sentences.atAGlance.opener.sentence}</p>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ color: '#8aa0c9', textAlign: 'left' }}>
                <th style={{ padding: '6px 8px' }}>Doctrine</th>
                <th style={{ padding: '6px 8px' }}>Band</th>
                <th style={{ padding: '6px 8px' }}>Band label</th>
                <th style={{ padding: '6px 8px' }}>Score</th>
                <th style={{ padding: '6px 8px' }}>Truth state</th>
                <th style={{ padding: '6px 8px' }}>Resolution class</th>
                <th style={{ padding: '6px 8px' }}>Potential</th>
                <th style={{ padding: '6px 8px' }}>Truth label</th>
              </tr>
            </thead>
            <tbody>
              {sentences.atAGlance.rows.map((row) => (
                <tr key={row.doctrineId} style={{ borderTop: '1px solid #1e2a47' }}>
                  <td style={{ padding: '6px 8px' }}>{row.doctrineId}</td>
                  <td style={{ padding: '6px 8px' }}>{row.band}</td>
                  <td style={{ padding: '6px 8px' }}>{row.bandLabel}</td>
                  <td style={{ padding: '6px 8px' }}>{row.score}</td>
                  <td style={{ padding: '6px 8px' }}>{row.truthState}</td>
                  <td style={{ padding: '6px 8px' }}>{row.resolutionClass}</td>
                  <td style={{ padding: '6px 8px' }}>{row.potentialLabel}</td>
                  <td style={{ padding: '6px 8px' }}>{row.truthLabel}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section style={card}>
        <div style={label}>Zoom — doctrine details</div>
        <p style={{ color: '#c6d3ee' }}>{sentences.zoom.opener.sentence}</p>
        {data.chain.map((hop) => {
          const intro = sentences.zoom.doctrineIntros[hop.doctrineId];
          return (
            <details key={hop.doctrineId} style={{ ...subcard, cursor: 'pointer' }}>
              <summary style={{ fontWeight: 600 }}>
                {hop.doctrineId} — band {hop.result.band} — truth {hop.result.doctrineTruthState} — score {hop.result.scores.final}
              </summary>
              <div style={{ marginTop: 8 }}>
                {intro ? <p style={{ color: '#c6d3ee' }}>{intro}</p> : null}
                <KV k="scores.base" v={hop.result.scores.base} />
                <KV k="scores.final" v={hop.result.scores.final} />
                <KV k="band" v={hop.result.band} />
                <KV k="doctrineTruthState" v={hop.result.doctrineTruthState} />
                <KV k="resolutionClass" v={hop.result.resolutionClass} />
                <KV k="batonConsumption" v={hop.result.batonConsumption} />
                <KV k="explanation" v={hop.result.explanation} />

                <div style={{ ...label, marginTop: 10 }}>Doctrine reason codes</div>
                <div>{hop.result.doctrineReasonCodes.map((c, i) => <span key={`${c}-${i}`} style={pill}>{c}</span>)}</div>

                <div style={{ ...label, marginTop: 10 }}>Variables</div>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                    <thead>
                      <tr style={{ color: '#8aa0c9', textAlign: 'left' }}>
                        <th style={{ padding: '4px 6px' }}>key</th>
                        <th style={{ padding: '4px 6px' }}>score</th>
                        <th style={{ padding: '4px 6px' }}>evidenceState</th>
                        <th style={{ padding: '4px 6px' }}>truthState</th>
                        <th style={{ padding: '4px 6px' }}>reasonCodes</th>
                        <th style={{ padding: '4px 6px' }}>explanation</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(hop.result.variables).map(([k, v]) => (
                        <tr key={k} style={{ borderTop: '1px solid #1e2a47' }}>
                          <td style={{ padding: '4px 6px' }}>{k}</td>
                          <td style={{ padding: '4px 6px' }}>{v.score}</td>
                          <td style={{ padding: '4px 6px' }}>{v.evidenceState}</td>
                          <td style={{ padding: '4px 6px' }}>{v.truthState}</td>
                          <td style={{ padding: '4px 6px' }}>{v.reasonCodes.join(', ')}</td>
                          <td style={{ padding: '4px 6px' }}>{v.explanation}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div style={{ ...label, marginTop: 10 }}>Baton (normalized)</div>
                <Json value={hop.baton} />
                <div style={{ ...label, marginTop: 10 }}>Prior baton</div>
                <Json value={hop.priorBaton} />
                <div style={{ ...label, marginTop: 10 }}>Raw baton (from kernel)</div>
                <Json value={hop.result.baton} />
                <div style={{ ...label, marginTop: 10 }}>Audit (kernel)</div>
                <Json value={hop.result.audit} />
              </div>
            </details>
          );
        })}
      </section>

      <FindingsPanel sourceInput={data.sourceInput} chain={data.chain} />

      <section style={card}>
        <div style={label}>Attribution</div>
        <KV k="state" v={spanAttribution.state} />
        <KV k="label" v={spanAttribution.label} />
      </section>

      <section style={card}>
        <div style={label}>Audit / integrity</div>
        {[
          'doctrineCount',
          'doctrineIds',
          'batonHopCount',
          'backwardTraceLength',
          'replayVerification.passed',
          'replayVerification.details',
          'batonIntegrity.passed',
          'traceIntegrity.passed',
          'allPassed',
        ].map((key) => {
          const value = readPath(data.audit, key);
          return <KV key={key} k={key} v={Array.isArray(value) ? value.join(' → ') : value === undefined ? '(not present in audit)' : value} />;
        })}
        <details style={{ marginTop: 10 }}>
          <summary style={{ cursor: 'pointer', color: '#8aa0c9' }}>Full audit JSON</summary>
          <Json value={data.audit} />
        </details>
      </section>

      <section style={card}>
        <div style={label}>Relay receipt</div>
        <KV k="sourceInputHash" v={data.receipt.sourceInputHash} />
        <KV k="canonicalChainHash" v={data.receipt.canonicalChainHash} />
        <KV k="canonicalBatonLineageHash" v={data.receipt.canonicalBatonLineageHash} />
        <KV k="deterministic" v={data.receipt.deterministic} />
        <KV k="finalReview.finalVerdict" v={data.receipt.finalReview.finalVerdict} />
        <details style={{ marginTop: 10 }}>
          <summary style={{ cursor: 'pointer', color: '#8aa0c9' }}>Proof matrix</summary>
          <Json value={data.receipt.proofMatrix} />
        </details>
        <details style={{ marginTop: 10 }}>
          <summary style={{ cursor: 'pointer', color: '#8aa0c9' }}>Final review</summary>
          <Json value={data.receipt.finalReview} />
        </details>
      </section>

      <section style={card}>
        <div style={label}>Sentence receipt</div>
        <KV k="libraryVersion" v={sentenceReceipt.libraryVersion} />
        <KV k="sentenceReceiptHash" v={sentenceReceipt.sentenceReceiptHash} />
        <div style={{ overflowX: 'auto', marginTop: 10 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr style={{ color: '#8aa0c9', textAlign: 'left' }}>
                <th style={{ padding: '4px 6px' }}>section</th>
                <th style={{ padding: '4px 6px' }}>poolKey</th>
                <th style={{ padding: '4px 6px' }}>index</th>
                <th style={{ padding: '4px 6px' }}>seed</th>
                <th style={{ padding: '4px 6px' }}>sentenceHash</th>
                <th style={{ padding: '4px 6px' }}>libraryVersion</th>
              </tr>
            </thead>
            <tbody>
              {sentenceReceipt.sections.map((s) => (
                <tr key={`${s.section}-${s.index}`} style={{ borderTop: '1px solid #1e2a47' }}>
                  <td style={{ padding: '4px 6px' }}>{s.section}</td>
                  <td style={{ padding: '4px 6px' }}>{s.poolKey}</td>
                  <td style={{ padding: '4px 6px' }}>{s.index}</td>
                  <td style={{ padding: '4px 6px', wordBreak: 'break-all' }}>{s.seed}</td>
                  <td style={{ padding: '4px 6px', wordBreak: 'break-all' }}>{s.sentenceHash}</td>
                  <td style={{ padding: '4px 6px' }}>{s.libraryVersion}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section style={card}>
        <div style={label}>Baton lineage</div>
        <Json value={data.batonLineage} />
      </section>

      <section style={card}>
        <div style={label}>Backward trace</div>
        <Json value={data.backwardTrace} />
      </section>

      <section style={card}>
        <div style={label}>Raw response (full engine output)</div>
        <details>
          <summary style={{ cursor: 'pointer', color: '#8aa0c9' }}>Show JSON</summary>
          <Json value={response} />
        </details>
      </section>
    </section>
  );
}
