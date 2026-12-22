import { runFullDoctrineRelay } from '../../../src/verification/runtime/relay/runFullDoctrineRelay';

const STRESS_SCENARIOS = [
  { id: 'high_context_thread', text: 'Following up on our Monday discussion about the deployment pipeline. As discussed, I have drafted the migration plan we outlined. Since then, the team has completed the first two phases. Here are the next steps based on your feedback from last week.' },
  { id: 'cold_vague_cta', text: 'Hope you are doing well. Just wanted to reach out and see if we could connect sometime. Let me know if you have time for a chat.' },
  { id: 'inflated_low_value', text: 'This is an absolutely incredible, game-changing opportunity! I am beyond excited about this revolutionary, unprecedented development. Let me know if you want to chat.' },
  { id: 'precise_followup_visible_outcome', text: 'Per our call last Thursday, I reviewed your pipeline data and identified two stages where deals are stalling. The attached report shows the pattern. Reply approve and I will implement the fix this week.' },
  { id: 'artificial_urgency_high_friction', text: 'URGENT: Please review the entire 50-page document and compile a report. Coordinate across three departments ASAP. This cannot wait.' },
  { id: 'resource_only', text: 'Sharing a case study from a company with a similar tech stack. Thought your team might find it helpful. No action needed from your side.' },
  { id: 'reconnect', text: 'It has been a while since we last connected. I saw your team launched the new product — congratulations. Would love to catch up when you have a moment.' },
  { id: 'sparse_draft', text: 'Quick update. Report attached. Thoughts?' },
  { id: 'high_stakes_sensitive', text: 'I understand the compliance deadline is creating significant pressure on your team. Concerned about the budget risk. Here is a revised plan that addresses the blocker you raised.' },
  { id: 'path_simple_consequence_visible', text: 'This fix will save your team 4 hours per week. Just reply yes to proceed. If we delay, deployment failures will continue.' },
  { id: 'optional_drift', text: 'If you are interested, no obligation, just food for thought. Something to consider maybe someday when you get around to it.' },
  { id: 'high_continuity_reciprocity_action', text: 'Following up on your Q2 integration blocker. Based on your team feedback, this deployment guide covers the three failure modes. Reply approve before the deadline and I will push the patch. The savings will be immediate.' },
];

describe('Full Doctrine Relay Stress Scenarios', () => {
  for (const scenario of STRESS_SCENARIOS) {
    describe(scenario.id, () => {
      const result = runFullDoctrineRelay(scenario.text);

      it('chain runs with all 12 doctrines', () => {
        expect(result.chain.length).toBe(12);
      });

      it('outputs are deterministic', () => {
        expect(result.deterministic).toBe(true);
      });

      it('baton lineage exists', () => {
        expect(result.batonLineage.length).toBe(12);
        for (const b of result.batonLineage) {
          expect(Object.keys(b.fields).length).toBeGreaterThan(0);
        }
      });

      it('backward trace exists', () => {
        expect(result.backwardTrace.chain.length).toBe(12);
        expect(result.backwardTrace.sourceInput).toBe(scenario.text);
      });

      it('replay verification passes', () => {
        expect(result.replayVerification.passed).toBe(true);
      });
    });
  }
});
