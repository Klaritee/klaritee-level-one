export function buildFullVerificationReport(results: any[]) {
  if (!Array.isArray(results) || results.length === 0) {
    return {
      totalRuns: 0,
      passedRuns: 0,
      failedRuns: 0,
      passRate: 0,
      verdict: 'BLOCKED',
      failures: ['No verification runs were produced.'],
      failureDetails: [],
    };
  }

  const failureDetails: any[] = [];
  let passedRuns = 0;

  results.forEach((run, index) => {
    const passFields = ['doctrine', 'witness', 'resolution', 'deviation', 'structural'];
    const missingPassObjects = passFields.filter((field) => !run?.[field] || typeof run[field].pass !== 'boolean');

    if (missingPassObjects.length > 0) {
      failureDetails.push({
        index,
        run,
        reasons: [`Missing pass objects: ${missingPassObjects.join(', ')}`],
      });
      return;
    }

    const failingDomains = passFields.filter((field) => run[field].pass !== true);
    const integrity = run.verificationIntegrity === true;

    if (failingDomains.length > 0 || !integrity) {
      const reasons = [...failingDomains.map((field) => `${field} failed`)];
      if (!integrity) reasons.push('verificationIntegrity is false');

      failureDetails.push({ index, run, reasons });
      return;
    }

    passedRuns += 1;
  });

  const failedRuns = results.length - passedRuns;

  return {
    totalRuns: results.length,
    passedRuns,
    failedRuns,
    passRate: passedRuns / results.length,
    verdict: failedRuns === 0 ? 'PASS' : 'FAIL',
    failures: failureDetails.map((detail) => detail.reasons).flat(),
    failureDetails,
  };
}
