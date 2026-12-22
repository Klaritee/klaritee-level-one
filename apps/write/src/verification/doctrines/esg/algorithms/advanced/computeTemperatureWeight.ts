import { ESG_REQUIREMENT_BY_TEMPERATURE } from '../../core/constants';
import type { EsgTemperature } from '../../core/edgeTypes';

export function computeTemperatureWeight(temperature: EsgTemperature): number {
  return ESG_REQUIREMENT_BY_TEMPERATURE[temperature];
}
