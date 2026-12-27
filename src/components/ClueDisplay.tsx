import type { ReactNode } from 'react';
import type { HintType, Question } from '../types/question';
import {
  buildClueSegments,
  type ClueSegment,
  formatEnumeration,
  HINT_META,
} from '../utils/clue';
import { SquareText } from './SquareText';

interface ClueDisplayProps {
  question: Question;
  revealedHints: HintType[];
}

function renderSegmentNodes(segments: ClueSegment[], depth = 0): ReactNode[] {
  const nodes: ReactNode[] = [];
  let i = 0;

  while (i < segments.length) {
    const current = segments[i];
    if (current.hintTypes.length === 0) {
      nodes.push(
        <span key={`${depth}-${i}`}>
          <SquareText text={current.text} />
        </span>,
      );
      i += 1;
      continue;
    }

    // Choose the hint type spanning the longest contiguous run so enclosing hints
    // (like Definition around Fodder in Q15) wrap inner pills cleanly.
    let outerType = current.hintTypes[0];
    let outerEnd = i + 1;
    for (const candidate of current.hintTypes) {
      let end = i + 1;
      while (end < segments.length && segments[end].hintTypes.includes(candidate)) {
        end += 1;
      }
      if (end > outerEnd) {
        outerEnd = end;
        outerType = candidate;
      }
    }

    const innerSegments = segments.slice(i, outerEnd).map((seg) => ({
      text: seg.text,
      hintTypes: seg.hintTypes.filter((type) => type !== outerType),
    }));
    const hasNested = innerSegments.some((seg) => seg.hintTypes.length > 0);
    const meta = HINT_META[outerType];
    const markClass =
      depth > 0
        ? `px-1 py-[1px] ${meta.nestedHighlightClass}`
        : `px-1.5 py-0.5 ${meta.highlightClass}${hasNested ? ' border-b-2 border-current/45' : ''}`;

    nodes.push(
      <mark
        key={`${depth}-${i}-${outerType}`}
        data-hint-type={outerType}
        data-nested={depth > 0 ? 'true' : 'false'}
        className={`rounded-md font-semibold transition-colors box-decoration-clone ${markClass}`}
      >
        {renderSegmentNodes(innerSegments, depth + 1)}
      </mark>,
    );

    i = outerEnd;
  }

  return nodes;
}

export function ClueDisplay({ question, revealedHints }: ClueDisplayProps) {
  const segments = buildClueSegments(question.clue, question, revealedHints);
  const enumeration = formatEnumeration(question.answer);

  return (
    <div className="space-y-4">
      <p className="text-center text-2xl font-medium leading-[1.8] tracking-tight text-stone-900 sm:text-3xl sm:leading-[1.8]">
        {renderSegmentNodes(segments)}{' '}
        <span className="whitespace-nowrap font-normal text-stone-500">{enumeration}</span>
      </p>

      {revealedHints.length > 0 && (
        <div
          className="flex flex-wrap items-center justify-center gap-2"
          aria-label="Revealed hint legend"
        >
          {revealedHints.map((hintType) => {
            const meta = HINT_META[hintType];
            return (
              <span
                key={hintType}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${meta.badgeClass}`}
              >
                {meta.label}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}
