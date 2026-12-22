import { isLegalResolutionClass } from '../core/truthResolutionClasses';

export const assertLegalResolutionClass = (value: unknown): void => {
  if (!isLegalResolutionClass(value)) {
    throw new Error(`Illegal legal resolution class: ${String(value)}`);
  }
};
