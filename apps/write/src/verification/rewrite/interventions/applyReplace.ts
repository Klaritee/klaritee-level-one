export function applyReplace(sentences: string[], targetZone: string, purpose: string): string[] {
  const result = [...sentences];
  const replacements: Record<string, string> = {
    'concrete_next_step': 'Reply with your approval and I will proceed immediately',
    'continuity_reentry': 'Following up on our previous conversation about this topic',
    'continuity_anchor': 'As we discussed, here is the update on this',
    'context_linked_emotional_statement': 'Given what your team has been navigating, this is particularly relevant',
    'directed_low_friction_next_step': 'Would a brief reply confirming your direction be helpful here',
    'role_aware_language': 'In your capacity leading this initiative',
    'real_stakes_not_theatrical_pressure': 'The timeline creates a real decision point for your team',
    'make_next_step_binary_or_obvious': 'Reply yes to proceed or let me know if you need more context',
  };
  const text = replacements[purpose] ?? purpose;
  const zoneIndex = findZoneIndex(result, targetZone);
  if (zoneIndex >= 0 && zoneIndex < result.length) { result[zoneIndex] = text; }
  return result;
}

function findZoneIndex(sentences: string[], zone: string): number {
  const askTerms = /reply|approve|confirm|schedule|review|decide|submit|sign|let me know/i;
  const openingTerms = /hope you|just wanted|hello|hi there|good morning/i;
  const urgencyTerms = /urgent|asap|immediately|right away|limited time|act now/i;
  switch (zone) {
    case 'opening': return 0;
    case 'cta': return sentences.findIndex(s => askTerms.test(s));
    case 'secondary_cta': { const first = sentences.findIndex(s => askTerms.test(s)); return sentences.findIndex((s, i) => i > first && askTerms.test(s)); }
    case 'generic_emotional_phrase': return sentences.findIndex(s => openingTerms.test(s));
    case 'urgency_language': return sentences.findIndex(s => urgencyTerms.test(s));
    case 'role_language': return 0;
    case 'reader_reference': return 0;
    case 'polished_filler': return sentences.findIndex(s => openingTerms.test(s));
    default: return 0;
  }
}
