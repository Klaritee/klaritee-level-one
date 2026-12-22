export function runPass2Witness(result: any) {
  const failures: string[] = [];

  if (!result || typeof result !== 'object') {
    return { pass: false, failures: ['Result payload is missing or non-object.'] };
  }

  const signals = result.signals;
  if (!signals || typeof signals !== 'object' || Object.keys(signals).length === 0) {
    failures.push('Signals map is missing or empty.');
  }

  for (const [doctrine, signal] of Object.entries(signals || {})) {
    if (!signal || typeof signal !== 'object') {
      failures.push(`Signal is not object for doctrine ${doctrine}`);
      continue;
    }

    const variables = (signal as any).variables;
    if (!variables || typeof variables !== 'object' || Object.keys(variables).length === 0) {
      failures.push(`No variables provided for doctrine ${doctrine}`);
      continue;
    }

    for (const [variable, packet] of Object.entries(variables)) {
      if (!packet || typeof packet !== 'object') {
        failures.push(`Variable packet missing for ${doctrine}.${variable}`);
        continue;
      }

      const witnessChain = (packet as any).witnessChain;
      if (!Array.isArray(witnessChain) || witnessChain.length === 0) {
        failures.push(`Witness chain missing for ${doctrine}.${variable}`);
        continue;
      }

      if (witnessChain.some((entry) => entry === null || entry === undefined || entry === '')) {
        failures.push(`Witness chain contains non-claimable entries for ${doctrine}.${variable}`);
      }
    }
  }

  return {
    pass: failures.length === 0,
    failures,
  };
}
