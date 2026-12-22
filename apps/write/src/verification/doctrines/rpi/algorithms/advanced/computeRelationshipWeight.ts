import { RPI_RELATIONSHIP_REQUIREMENT } from '../../core/constants';
import type { RpiRelationship } from '../../core/edgeTypes';
export function computeRelationshipWeight(relationship: RpiRelationship): number { return RPI_RELATIONSHIP_REQUIREMENT[relationship]; }
