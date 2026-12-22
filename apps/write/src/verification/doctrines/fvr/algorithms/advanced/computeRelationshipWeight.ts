import { FVR_RELATIONSHIP_WEIGHT } from '../../core/constants';
import type { FvrRelationship } from '../../core/edgeTypes';
export function computeRelationshipWeight(relationship: FvrRelationship): number { return FVR_RELATIONSHIP_WEIGHT[relationship]; }
