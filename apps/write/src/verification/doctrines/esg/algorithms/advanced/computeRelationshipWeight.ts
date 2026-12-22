import { ESG_EXPECTATION_BY_RELATIONSHIP } from '../../core/constants';
import type { EsgRelationship } from '../../core/edgeTypes';

export function computeRelationshipWeight(relationship: EsgRelationship): number {
  return ESG_EXPECTATION_BY_RELATIONSHIP[relationship];
}
