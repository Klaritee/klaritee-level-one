import type { RawCuadAnswer, RawCuadQA } from '../types.js';

export interface TapResolvedSpan {
  text: string;
  start: number | null;
  end: number | null;
  normalizedStart: number | null;
  normalizedEnd: number | null;
  resolvedBy: 'answer_start' | 'exact_match' | 'normalized_whitespace' | 'unresolved';
}

export interface TapNormalizedAnswer {
  text: string;
  answerStart: number | null;
  resolvedSpan: TapResolvedSpan;
}

export interface TapNormalizedReference {
  qaId: string;
  categoryName: string;
  question: string;
  answers: TapNormalizedAnswer[];
  rawContext: string;
  normalizedContext: string;
}

export interface TapNormalizedDocument {
  contractId: string;
  title: string;
  rawText: string;
  normalizedText: string;
  sourceFile?: string;
  references: TapNormalizedReference[];
}

export function normalizeWhitespace(value: string): string {
  return value
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\t/g, ' ')
    .replace(/ +/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function findExactSpan(context: string, answer: string): { start: number; end: number } | null {
  const start = context.indexOf(answer);
  if (start >= 0) {
    return { start, end: start + answer.length };
  }
  return null;
}

function findNormalizedSpan(context: string, answer: string): { start: number; end: number } | null {
  const normalizedContext = normalizeWhitespace(context);
  const normalizedAnswer = normalizeWhitespace(answer);
  const start = normalizedContext.indexOf(normalizedAnswer);
  if (start >= 0) {
    return { start, end: start + normalizedAnswer.length };
  }
  return null;
}

export function resolveAnswerSpan(context: string, answer: RawCuadAnswer): TapResolvedSpan {
  const rawText = answer.text;
  if (typeof answer.answer_start === 'number' && answer.answer_start >= 0) {
    const start = answer.answer_start;
    const end = start + rawText.length;
    if (context.slice(start, end) === rawText) {
      return {
        text: rawText,
        start,
        end,
        normalizedStart: null,
        normalizedEnd: null,
        resolvedBy: 'answer_start'
      };
    }
  }

  const exact = findExactSpan(context, rawText);
  if (exact) {
    return {
      text: rawText,
      start: exact.start,
      end: exact.end,
      normalizedStart: null,
      normalizedEnd: null,
      resolvedBy: 'exact_match'
    };
  }

  const normalizedSpan = findNormalizedSpan(context, rawText);
  if (normalizedSpan) {
    return {
      text: rawText,
      start: null,
      end: null,
      normalizedStart: normalizedSpan.start,
      normalizedEnd: normalizedSpan.end,
      resolvedBy: 'normalized_whitespace'
    };
  }

  return {
    text: rawText,
    start: null,
    end: null,
    normalizedStart: null,
    normalizedEnd: null,
    resolvedBy: 'unresolved'
  };
}

export function normalizeTapDocument(
  contractId: string,
  title: string,
  paragraphs: Array<{ qas: RawCuadQA[]; context: string }> ,
  rawText: string,
  sourceFile?: string
): TapNormalizedDocument {
  const normalizedText = normalizeWhitespace(rawText);

  const references = paragraphs.flatMap((paragraph) => {
    const normalizedContext = normalizeWhitespace(paragraph.context);
    return paragraph.qas.map((qa) => {
      const categoryName = qa.id.split('__').pop()?.trim() ?? 'Unknown';
      const answers = qa.answers.map((answer) => ({
        text: answer.text,
        answerStart: typeof answer.answer_start === 'number' ? answer.answer_start : null,
        resolvedSpan: resolveAnswerSpan(paragraph.context, answer)
      }));

      return {
        qaId: qa.id,
        categoryName,
        question: qa.question,
        answers,
        rawContext: paragraph.context,
        normalizedContext
      };
    });
  });

  return {
    contractId,
    title,
    rawText,
    normalizedText,
    sourceFile,
    references
  };
}
