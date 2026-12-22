/**
 * Normalizes the different doctrine output shapes into one canonical shape.
 * ILS/RTI return { doctrinePacket, variables, ... } (envelope).
 * CTS/ESG/OGC return the doctrine packet directly at top level.
 */
import type { DoctrineId, NormalizedDoctrineResult } from './contracts';

export function normalizeDoctrineOutput(
  doctrineId: DoctrineId,
  raw: Record<string, unknown>,
  batonConsumption: NormalizedDoctrineResult['batonConsumption'],
): NormalizedDoctrineResult {
  // ILS and RTI wrap in envelope
  if (doctrineId === 'ILS' || doctrineId === 'RTI') {
    const packet = raw.doctrinePacket as Record<string, unknown>;
    const vars = raw.variables as Record<string, unknown>;
    const scoreKey = doctrineId === 'ILS' ? 'ilsFinal' : 'rtiFinal';
    const baseKey = doctrineId === 'ILS' ? 'ilsBase' : 'rtiBase';
    return {
      doctrineId,
      scores: { base: (packet[baseKey] as number) ?? 0, final: (packet[scoreKey] as number) ?? 0 },
      band: doctrineId === 'ILS' ? ((packet.band as Record<string, unknown>)?.label as string ?? '') : ((packet.band as Record<string, unknown>)?.label as string ?? ''),
      doctrineTruthState: packet.doctrineTruthState as string,
      resolutionClass: packet.resolutionClass as string,
      doctrineReasonCodes: packet.doctrineReasonCodes as string[],
      variables: normalizeVariables(vars),
      baton: packet.baton as Record<string, unknown>,
      audit: null,
      explanation: (packet.explanation as Record<string, unknown>)?.summary as string ?? '',
      batonConsumption,
    };
  }

  // FVR uses ratio shape: friction as base, fvr ratio as final
  if (doctrineId === 'FVR') {
    return {
      doctrineId,
      scores: { base: (raw.friction as number) ?? 0, final: (raw.fvr as number) ?? 0 },
      band: raw.band as string,
      doctrineTruthState: raw.doctrineTruthState as string,
      resolutionClass: raw.resolutionClass as string,
      doctrineReasonCodes: raw.doctrineReasonCodes as string[],
      variables: normalizeVariables(raw.variables as Record<string, unknown>),
      baton: raw.baton as Record<string, unknown>,
      audit: (raw.audit as Record<string, unknown>) ?? null,
      explanation: raw.explanation as string,
      batonConsumption,
    };
  }

  // MTE uses mteBase/mteFinal
  if (doctrineId === 'MTE') {
    return {
      doctrineId,
      scores: { base: (raw.mteBase as number) ?? 0, final: (raw.mteFinal as number) ?? 0 },
      band: raw.band as string,
      doctrineTruthState: raw.doctrineTruthState as string,
      resolutionClass: raw.resolutionClass as string,
      doctrineReasonCodes: raw.doctrineReasonCodes as string[],
      variables: normalizeVariables(raw.variables as Record<string, unknown>),
      baton: raw.baton as Record<string, unknown>,
      audit: (raw.audit as Record<string, unknown>) ?? null,
      explanation: raw.explanation as string,
      batonConsumption,
    };
  }

  // MFDX uses intentDensity as base, mfdx as final (differential, can be negative)
  if (doctrineId === 'MFDX') {
    return {
      doctrineId,
      scores: { base: (raw.intentDensity as number) ?? 0, final: (raw.mfdx as number) ?? 0 },
      band: raw.band as string,
      doctrineTruthState: raw.doctrineTruthState as string,
      resolutionClass: raw.resolutionClass as string,
      doctrineReasonCodes: raw.doctrineReasonCodes as string[],
      variables: normalizeVariables(raw.variables as Record<string, unknown>),
      baton: raw.baton as Record<string, unknown>,
      audit: (raw.audit as Record<string, unknown>) ?? null,
      explanation: raw.explanation as string,
      batonConsumption,
    };
  }

  // RATH uses rathBase/rathFinal
  if (doctrineId === 'RATH') {
    return {
      doctrineId,
      scores: { base: (raw.rathBase as number) ?? 0, final: (raw.rathFinal as number) ?? 0 },
      band: raw.band as string,
      doctrineTruthState: raw.doctrineTruthState as string,
      resolutionClass: raw.resolutionClass as string,
      doctrineReasonCodes: raw.doctrineReasonCodes as string[],
      variables: normalizeVariables(raw.variables as Record<string, unknown>),
      baton: raw.baton as Record<string, unknown>,
      audit: (raw.audit as Record<string, unknown>) ?? null,
      explanation: raw.explanation as string,
      batonConsumption,
    };
  }

  // MCI uses mciBase/mciFinal (can be negative)
  if (doctrineId === 'MCI') {
    return {
      doctrineId,
      scores: { base: (raw.mciBase as number) ?? 0, final: (raw.mciFinal as number) ?? 0 },
      band: raw.band as string,
      doctrineTruthState: raw.doctrineTruthState as string,
      resolutionClass: raw.resolutionClass as string,
      doctrineReasonCodes: raw.doctrineReasonCodes as string[],
      variables: normalizeVariables(raw.variables as Record<string, unknown>),
      baton: raw.baton as Record<string, unknown>,
      audit: (raw.audit as Record<string, unknown>) ?? null,
      explanation: raw.explanation as string,
      batonConsumption,
    };
  }

  // CTS/ESG/OGC/RPI/NTI are top-level packets
  const scorePrefix = doctrineId === 'CTS' ? 'cts' : doctrineId === 'ESG' ? 'esg' : doctrineId === 'OGC' ? 'ogc' : doctrineId === 'RPI' ? 'rpi' : 'nti';
  return {
    doctrineId,
    scores: { base: (raw[`${scorePrefix}Base`] as number) ?? 0, final: (raw[`${scorePrefix}Final`] as number) ?? 0 },
    band: raw.band as string,
    doctrineTruthState: raw.doctrineTruthState as string,
    resolutionClass: raw.resolutionClass as string,
    doctrineReasonCodes: raw.doctrineReasonCodes as string[],
    variables: normalizeVariables(raw.variables as Record<string, unknown>),
    baton: raw.baton as Record<string, unknown>,
    audit: (raw.audit as Record<string, unknown>) ?? null,
    explanation: raw.explanation as string,
    batonConsumption,
  };
}

function normalizeVariables(vars: Record<string, unknown>): NormalizedDoctrineResult['variables'] {
  const result: NormalizedDoctrineResult['variables'] = {};
  for (const [key, val] of Object.entries(vars)) {
    const v = val as Record<string, unknown>;
    result[key] = {
      score: v.score as number,
      evidenceState: v.evidenceState as string,
      truthState: v.truthState as string,
      reasonCodes: (v.reasonCodes ?? v.reasons ?? []) as string[],
      explanation: (v.explanation ?? '') as string,
    };
  }
  return result;
}
