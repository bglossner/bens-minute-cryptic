import { describe, expect, it } from 'vitest';
import {
  buildClueSegments,
  findHintSpans,
  formatEnumeration,
  getAvailableHintTypes,
  truncateClue,
} from '../utils/clue';
import { getQuestionById, questions } from '../data/questions';
import type { Question } from '../types/question';

const sampleQuestion: Question = {
  id: 1,
  clue: 'Bum cracks extremely soapy and fresh',
  indicators: ['cracks', 'extremely'],
  fodder: ['Bum', 'soapy'],
  definition: ['fresh'],
  answer: 'sassy',
};

describe('clue utilities', () => {
  it('formats single-word and multi-word enumerations', () => {
    expect(formatEnumeration('sassy')).toBe('(5)');
    expect(formatEnumeration('hello world')).toBe('(5, 5)');
    expect(formatEnumeration('ice-cream cone')).toBe('(8, 4)');
  });

  it('truncates long clues consistently', () => {
    expect(truncateClue('Short clue', 34)).toBe('Short clue');
    expect(truncateClue('Bum cracks extremely soapy and fresh', 20)).toBe('Bum cracks extremely…');
  });

  it('returns only hint types present on a question', () => {
    expect(getAvailableHintTypes(sampleQuestion)).toEqual(['indicator', 'fodder', 'definition']);
    expect(
      getAvailableHintTypes({
        id: 2,
        clue: 'Only def and fodder',
        fodder: ['def'],
        definition: ['fodder'],
        answer: 'test',
      }),
    ).toEqual(['fodder', 'definition']);
  });

  it('highlights all matching spans in sequence while preserving casing', () => {
    const segments = buildClueSegments(sampleQuestion.clue, sampleQuestion, [
      'indicator',
      'fodder',
    ]);

    expect(segments.filter((s) => s.hintTypes.includes('indicator')).map((s) => s.text)).toEqual([
      'cracks',
      'extremely',
    ]);
    expect(segments.filter((s) => s.hintTypes.includes('fodder')).map((s) => s.text)).toEqual([
      'Bum',
      'soapy',
    ]);
    expect(segments.some((s) => s.hintTypes.includes('definition'))).toBe(false);
    expect(segments.map((s) => s.text).join('')).toBe(sampleQuestion.clue);
  });

  it('respects word boundaries when highlighting short phrases', () => {
    const q: Question = {
      id: 3,
      clue: 'This is a test',
      indicators: ['is'],
      answer: 'test',
    };
    const segments = buildClueSegments(q.clue, q, ['indicator']);
    expect(segments.filter((s) => s.hintTypes.includes('indicator')).map((s) => s.text)).toEqual([
      'is',
    ]);
    expect(segments[0]).toEqual({ text: 'This ', hintTypes: [] });
  });

  it('validates all configured questions match every hint phrase sequentially', () => {
    for (const question of questions) {
      const available = getAvailableHintTypes(question);
      const expectedCount =
        (question.indicators?.length ?? 0) +
        (question.fodder?.length ?? 0) +
        (question.definition?.length ?? 0);
      const spans = findHintSpans(question.clue, question, available);
      expect(spans, `Q${question.id} span count`).toHaveLength(expectedCount);

      const segments = buildClueSegments(question.clue, question, available);
      expect(segments.map((s) => s.text).join('')).toBe(question.clue);
    }
  });

  it('only highlights the first "the" in Q14 because fodder is matched sequentially', () => {
    const q14 = getQuestionById(14)!;
    const segments = buildClueSegments(q14.clue, q14, ['fodder']);
    const fodderTexts = segments.filter((s) => s.hintTypes.includes('fodder')).map((s) => s.text);
    expect(fodderTexts).toEqual(['the', 'Shush', 'Eye']);
  });

  it('matches "□" adjacent to "d" and preserves overlapping fodder+definition in Q15', () => {
    const q15 = getQuestionById(15)!;
    const segments = buildClueSegments(q15.clue, q15, ['indicator', 'fodder', 'definition']);

    const squareSeg = segments.find((s) => s.text === '□');
    expect(squareSeg?.hintTypes).toEqual(['fodder', 'definition']);

    const tenSeg = segments.find((s) => s.text === '10');
    expect(tenSeg?.hintTypes).toEqual(['fodder', 'definition']);

    expect(segments.filter((s) => s.hintTypes.includes('indicator')).map((s) => s.text)).toEqual([
      'without',
    ]);
  });
});
