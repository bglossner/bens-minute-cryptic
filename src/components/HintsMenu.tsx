import { useEffect, useRef, useState } from 'react';
import { Check, Lightbulb, Type } from 'lucide-react';
import type { HintType, Question } from '../types/question';
import { getAvailableHintTypes, getHintPhrases, HINT_META } from '../utils/clue';

interface HintsMenuProps {
  question: Question;
  revealedHints: HintType[];
  revealedLetterCount: number;
  totalLetters: number;
  completed: boolean;
  onRevealHint: (hintType: HintType) => void;
  onRevealNextLetter: () => void;
}

export function HintsMenu({
  question,
  revealedHints,
  revealedLetterCount,
  totalLetters,
  completed,
  onRevealHint,
  onRevealNextLetter,
}: HintsMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const availableHints = getAvailableHintTypes(question);
  const allLettersRevealed = revealedLetterCount >= totalLetters;

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        disabled={completed}
        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-800 shadow-xs transition hover:border-stone-400 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
      >
        <Lightbulb className="h-4 w-4 text-amber-500" />
        Hints
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Hint options"
          className="absolute bottom-full left-0 z-20 mb-2 w-64 rounded-2xl border border-stone-200 bg-white p-2 shadow-xl sm:bottom-auto sm:top-full sm:mb-0 sm:mt-2"
        >
          <p className="px-2.5 pb-1.5 pt-1 text-xs font-semibold uppercase tracking-wide text-stone-400">
            Reveal hints
          </p>

          <div className="space-y-1">
            {availableHints.map((hintType) => {
              const meta = HINT_META[hintType];
              const isRevealed = revealedHints.includes(hintType);
              const count = getHintPhrases(question, hintType).length;
              const label = count > 1 ? meta.pluralLabel : meta.label;

              return (
                <button
                  key={hintType}
                  type="button"
                  role="menuitem"
                  disabled={isRevealed}
                  onClick={() => onRevealHint(hintType)}
                  className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-sm font-medium text-stone-800 transition hover:bg-stone-100 disabled:cursor-default disabled:opacity-65 disabled:hover:bg-transparent"
                >
                  <span className="flex items-center gap-2">
                    <span className={`h-3 w-3 rounded-full border ${meta.badgeClass}`} />
                    {isRevealed ? `${label} shown` : `Show ${label}`}
                  </span>
                  {isRevealed && <Check className="h-4 w-4 text-emerald-600" />}
                </button>
              );
            })}

            <div className="my-1 border-t border-stone-100" />

            <button
              type="button"
              role="menuitem"
              disabled={allLettersRevealed || completed}
              onClick={onRevealNextLetter}
              className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-sm font-medium text-stone-800 transition hover:bg-stone-100 disabled:cursor-default disabled:opacity-60 disabled:hover:bg-transparent"
            >
              <span className="flex items-center gap-2">
                <Type className="h-4 w-4 text-teal-600" />
                Reveal next letter
              </span>
              <span className="text-xs font-normal text-stone-500">
                {revealedLetterCount}/{totalLetters}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
