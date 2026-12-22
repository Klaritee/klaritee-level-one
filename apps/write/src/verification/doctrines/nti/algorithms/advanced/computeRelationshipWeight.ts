import { NTI_RELATIONSHIP_EXPECTATION } from '../../core/constants';
import type { NtiRelationship } from '../../core/edgeTypes';
export function computeRelationshipWeight(relationship: NtiRelationship): number { return NTI_RELATIONSHIP_EXPECTATION[relationship]; }
