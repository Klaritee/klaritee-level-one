import { MTE_COMPONENT_WEIGHTS } from '../core/constants';
export function computeMTEBase(input: { clarity: number; reciprocity: number; continuity: number; emotion: number; action: number; position: number; tension: number; efficiency: number; }) {
  return input.clarity * MTE_COMPONENT_WEIGHTS.CLARITY + input.reciprocity * MTE_COMPONENT_WEIGHTS.RECIPROCITY + input.continuity * MTE_COMPONENT_WEIGHTS.CONTINUITY + input.emotion * MTE_COMPONENT_WEIGHTS.EMOTION + input.action * MTE_COMPONENT_WEIGHTS.ACTION + input.position * MTE_COMPONENT_WEIGHTS.POSITION + input.tension * MTE_COMPONENT_WEIGHTS.TENSION + input.efficiency * MTE_COMPONENT_WEIGHTS.EFFICIENCY;
}
