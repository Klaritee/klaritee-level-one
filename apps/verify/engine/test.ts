import { evaluateExecutive } from "../app/api/evaluate/evaluateExecutive";

const text = `
We delivered a breakout quarter and will dominate the market by Q3.
This confirms our strategy is working, driven by strong execution.
`;

const result = evaluateExecutive(text);
console.log(JSON.stringify(result, null, 2));