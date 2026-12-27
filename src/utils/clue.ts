import type { HintType, Question } from '../types/question';

export interface ClueSegment {
  text: string;
  hintTypes: HintType[];
}

export const HINT_ORDER: HintType[] = ['indicator', 'fodder', 'definition'];

export const HINT_META: Record<
  HintType,
  {
    label: string;
    pluralLabel: string;
    highlightClass: string;
    nestedHighlightClass: string;
    badgeClass: string;
  }
> = {
  indicator: {
    label: 'Indicator',
    pluralLabel: 'Indicators',
    highlightClass: 'bg-violet-200/90 text-violet-950 ring-1 ring-violet-300',
    nestedHighlightClass: 'bg-violet-200 text-violet-950 ring-1 ring-violet-500',
    badgeClass: 'bg-violet-100 text-violet-800 border-violet-300',
  },
  fodder: {
    label: 'Fodder',
    pluralLabel: 'Fodder',
    highlightClass: 'bg-amber-200/90 text-amber-950 ring-1 ring-amber-300',
    nestedHighlightClass: 'bg-amber-200 text-amber-950 ring-1 ring-amber-500',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-300',
  },
  definition: {
    label: 'Definition',
    pluralLabel: 'Definition',
    highlightClass: 'bg-sky-200/90 text-sky-950 ring-1 ring-sky-300',
    nestedHighlightClass: 'bg-sky-200 text-sky-950 ring-1 ring-sky-500',
    badgeClass: 'bg-sky-100 text-sky-800 border-sky-300',
  },
};

export function getAnswerWords(answer: string): string[] {
  return answer
    .trim()
    .split(/\s+/)
    .map((word) => word.replace(/[^a-zA-Z]/g, ''))
    .filter(Boolean);
}

export function getNormalizedAnswer(answer: string): string {
  return getAnswerWords(answer).join('').toUpperCase();
}

export function formatEnumeration(answer: string): string {
  const counts = getAnswerWords(answer).map((word) => word.length);
  return `(${counts.join(', ')})`;
}

export function truncateClue(clue: string, maxLength = 34): string {
  const trimmed = clue.trim();
  if (trimmed.length <= maxLength) {
    return trimmed;
  }
  return `${trimmed.slice(0, maxLength).trimEnd()}…`;
}

export function getHintPhrases(question: Question, hintType: HintType): string[] {
  if (hintType === 'indicator') return question.indicators ?? [];
  if (hintType === 'fodder') return question.fodder ?? [];
  return question.definition ?? [];
}

export function getAvailableHintTypes(question: Question): HintType[] {
  return HINT_ORDER.filter((type) => getHintPhrases(question, type).some((p) => p.trim().length > 0));
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function createPhraseRegex(phrase: string): RegExp {
  // Only enforce ASCII letter boundaries on sides that actually begin/end with a letter,
  // so symbols like "□" in "□d" still match cleanly.
  const startBoundary = /^[a-zA-Z]/.test(phrase) ? '(?<![a-zA-Z])' : '';
  const endBoundary = /[a-zA-Z]$/.test(phrase) ? '(?![a-zA-Z])' : '';
  return new RegExp(`${startBoundary}${escapeRegExp(phrase)}${endBoundary}`, 'gi');
}

export interface MatchSpan {
  start: number;
  end: number;
  hintType: HintType;
}

export function findHintSpans(
  clue: string,
  question: Question,
  revealedHints: HintType[],
): MatchSpan[] {
  const spans: MatchSpan[] = [];

  for (const hintType of HINT_ORDER) {
    if (!revealedHints.includes(hintType)) continue;
    // Phrases within a hint type are matched sequentially left-to-right so repeated
    // words like "the" only highlight the occurrence matching their position in the list.
    let cursor = 0;
    for (const rawPhrase of getHintPhrases(question, hintType)) {
      const phrase = rawPhrase.trim();
      if (!phrase) continue;
      const regex = createPhraseRegex(phrase);
      regex.lastIndex = cursor;
      const match = regex.exec(clue);
      if (!match) continue;
      spans.push({
        start: match.index,
        end: match.index + match[0].length,
        hintType,
      });
      cursor = match.index + match[0].length;
    }
  }

  return spans;
}

export function buildClueSegments(
  clue: string,
  question: Question,
  revealedHints: HintType[],
): ClueSegment[] {
  if (revealedHints.length === 0) {
    return [{ text: clue, hintTypes: [] }];
  }

  const spans = findHintSpans(clue, question, revealedHints);
  if (spans.length === 0) {
    return [{ text: clue, hintTypes: [] }];
  }

  const cutSet = new Set<number>([0, clue.length]);
  for (const span of spans) {
    cutSet.add(span.start);
    cutSet.add(span.end);
  }
  const cuts = Array.from(cutSet).sort((a, b) => a - b);

  const segments: ClueSegment[] = [];
  for (let i = 0; i < cuts.length - 1; i += 1) {
    const start = cuts[i];
    const end = cuts[i + 1];
    if (start === end) continue;
    const active = HINT_ORDER.filter((type) =>
      spans.some((span) => span.hintType === type && span.start <= start && span.end >= end),
    );
    segments.push({ text: clue.slice(start, end), hintTypes: active });
  }

  return segments;
}
