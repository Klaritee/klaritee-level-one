const REQUIRED_TRUTH_STATES = new Set(['TRUE', 'FALSE', 'BLOCKED']);

export function runPass1Doctrine(result: any) {
  const failures: string[] = [];

  if (!result || typeof result !== 'object') {
    return { pass: false, failures: ['Result payload is missing or non-object.'] };
  }

  if (!Array.isArray(result.expectations) || result.expectations.length === 0) {
    failures.push('Missing doctrine expectations; doctrine pass cannot be claimable.');
  }

  const signals = result.signals;
  if (!signals || typeof signals !== 'object' || Object.keys(signals).length === 0) {
    failures.push('Signals map is missing or empty.');
  }

  for (const expectation of result.expectations || []) {
    const doctrine = expectation?.doctrine;
    const variable = expectation?.variable;

    if (!doctrine || !variable) {
      failures.push(`Expectation missing doctrine/variable: ${JSON.stringify(expectation)}`);
      continue;
    }

    const doctrineSignal = signals?.[doctrine];
    if (!doctrineSignal || typeof doctrineSignal !== 'object') {
      failures.push(`Missing doctrine signal: ${doctrine}`);
      continue;
    }

    const variablePacket = doctrineSignal.variables?.[variable];
    if (!variablePacket || typeof variablePacket !== 'object') {
      failures.push(`Missing doctrine variable packet: ${doctrine}.${variable}`);
      continue;
    }

    if (!Array.isArray(variablePacket.witnessChain) || variablePacket.witnessChain.length === 0) {
      failures.push(`Missing witness chain for ${doctrine}.${variable}`);
    }

    if (!REQUIRED_TRUTH_STATES.has(variablePacket.truthState)) {
      failures.push(`Invalid truthState for ${doctrine}.${variable}`);
    }

    if (typeof variablePacket.evidenceState !== 'string' || variablePacket.evidenceState.length === 0) {
      failures.push(`Missing evidenceState for ${doctrine}.${variable}`);
    }
  }

  return {
    pass: failures.length === 0,
    failures,
  };
}
