const REQUIRED_TRUTH_STATES = new Set(['TRUE', 'FALSE', 'BLOCKED']);

export function runPass3Resolution(result: any) {
  const failures: string[] = [];

  if (!result || typeof result !== 'object') {
    return { pass: false, failures: ['Result payload is missing or non-object.'] };
  }

  for (const [doctrine, signal] of Object.entries(result.signals || {})) {
    const variables = (signal as any)?.variables;

    if (!variables || typeof variables !== 'object' || Object.keys(variables).length === 0) {
      failures.push(`Resolution blocked: no variable packets for ${doctrine}`);
      continue;
    }

    for (const [variable, packet] of Object.entries(variables)) {
      const truthState = (packet as any)?.truthState;
      const evidenceState = (packet as any)?.evidenceState;

      if (!REQUIRED_TRUTH_STATES.has(truthState)) {
        failures.push(`Invalid truth state for ${doctrine}.${variable}`);
      }

      if (typeof evidenceState !== 'string' || evidenceState.length === 0) {
        failures.push(`Missing evidence state for ${doctrine}.${variable}`);
      }

      if (!Array.isArray((packet as any)?.resolution) && (packet as any)?.truthState !== 'BLOCKED') {
        failures.push(`Missing resolution trace for ${doctrine}.${variable}`);
      }
    }
  }

  if (!result.logicCompliance || typeof result.logicCompliance !== 'object') {
    failures.push('Missing logicCompliance block.');
  }

  return {
    pass: failures.length === 0,
    failures,
  };
}
