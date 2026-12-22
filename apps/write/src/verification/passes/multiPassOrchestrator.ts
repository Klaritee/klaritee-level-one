import { runPass1Doctrine } from './pass1Doctrine.js';
import { runPass2Witness } from './pass2Witness.js';
import { runPass3Resolution } from './pass3Resolution.js';
import { runPass4Deviation } from './pass4Deviation.js';
import { runPass5Structural } from './pass5Structural.js';

export function runMultiPassVerification(engine: (input: any) => any, input: any) {
  if (typeof engine !== 'function') {
    throw new Error('BLOCKED: verification engine must be a callable function.');
  }

  const results: any[] = [];

  for (let round = 0; round < 5; round++) {
    for (let repeat = 0; repeat < 5; repeat++) {
      const result = engine(input);

      if (!result || typeof result !== 'object') {
        throw new Error(`BLOCKED: engine returned non-object payload at round=${round}, repeat=${repeat}.`);
      }

      const doctrine = runPass1Doctrine(result);
      const witness = runPass2Witness(result);
      const resolution = runPass3Resolution(result);
      const deviation = runPass4Deviation(result);
      const structural = runPass5Structural(result);

      results.push({
        round,
        repeat,
        doctrine,
        witness,
        resolution,
        deviation,
        structural,
        verificationIntegrity:
          doctrine.pass &&
          witness.pass &&
          resolution.pass &&
          deviation.pass &&
          structural.pass,
      });
    }
  }

  return results;
}
