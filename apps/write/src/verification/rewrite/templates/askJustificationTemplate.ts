export function askJustificationTemplate(input: { contextOrValue: string; nextStep: string; }) { return `Because ${input.contextOrValue}, ${input.nextStep} is reasonable now.`; }
