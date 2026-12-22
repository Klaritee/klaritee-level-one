export function runPass4Deviation(result: any) {
  const failures: string[] = [];

  if (!result || typeof result !== 'object') {
    return { pass: false, failures: ['Result payload is missing or non-object.'] };
  }

  if (!result.drift || typeof result.drift !== 'object') {
    failures.push('Missing drift object.');
  } else {
    if (!Array.isArray(result.drift.contradictions)) {
      failures.push('Drift contradictions must be an array.');
    }

    if (typeof result.drift.evasionDetected !== 'boolean') {
      failures.push('Drift evasionDetected must be boolean.');
    }

    if (result.drift.contradictions?.some((item: any) => item === null || item === undefined)) {
      failures.push('Drift contradictions contain non-claimable entries.');
    }
  }

  if (!result.witness || typeof result.witness !== 'object') {
    failures.push('Missing witness block required for deviation analysis.');
  }

  return {
    pass: failures.length === 0,
    failures,
  };
}
