// Dominant Emotional Deficit: identifies the weakest axis in the emotional tensor.

type EstShape = {
  precision: number;
  situational: number;
  reader: number;
  authenticity: number;
  contextual: number;
};

export function computeDED(est: EstShape) {
  return Object.entries(est).sort((a, b) => a[1] - b[1])[0][0] as keyof EstShape;
}
