import { type ClipboardEvent, type KeyboardEvent, useRef } from 'react';
import { getAnswerWords } from '../utils/clue';

interface AnswerGridProps {
  answer: string;
  letters: string[];
  revealedLetterIndices: number[];
  completed: boolean;
  isWrong: boolean;
  isShaking: boolean;
  onShakeEnd: () => void;
  onChangeLetter: (index: number, value: string) => void;
  onSubmit: () => void;
}

export function AnswerGrid({
  answer,
  letters,
  revealedLetterIndices,
  completed,
  isWrong,
  isShaking,
  onShakeEnd,
  onChangeLetter,
  onSubmit,
}: AnswerGridProps) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const words = getAnswerWords(answer);
  const totalLetters = letters.length;

  const focusSlot = (index: number) => {
    if (index >= 0 && index < totalLetters) {
      inputRefs.current[index]?.focus();
    }
  };

  const findNextEditable = (fromIndex: number): number => {
    for (let i = fromIndex + 1; i < totalLetters; i += 1) {
      if (!revealedLetterIndices.includes(i)) return i;
    }
    return -1;
  };

  const findPrevEditable = (fromIndex: number): number => {
    for (let i = fromIndex - 1; i >= 0; i -= 1) {
      if (!revealedLetterIndices.includes(i)) return i;
    }
    return -1;
  };

  const handleInputChange = (index: number, rawValue: string) => {
    if (completed || revealedLetterIndices.includes(index)) return;
    const cleaned = rawValue.replace(/[^a-zA-Z]/g, '');
    if (!cleaned) {
      onChangeLetter(index, '');
      return;
    }
    onChangeLetter(index, cleaned.slice(-1));
    const next = findNextEditable(index);
    if (next !== -1) focusSlot(next);
  };

  const handleKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      onSubmit();
      return;
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      focusSlot(index - 1);
      return;
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      focusSlot(index + 1);
      return;
    }
    if (event.key === 'Backspace') {
      if (completed) return;
      const isRevealed = revealedLetterIndices.includes(index);
      if (!isRevealed && letters[index]) {
        event.preventDefault();
        onChangeLetter(index, '');
        return;
      }
      const prev = findPrevEditable(index);
      if (prev !== -1) {
        event.preventDefault();
        onChangeLetter(prev, '');
        focusSlot(prev);
      }
    }
  };

  const handlePaste = (startIndex: number, event: ClipboardEvent<HTMLInputElement>) => {
    if (completed) return;
    const pasted = event.clipboardData.getData('text').replace(/[^a-zA-Z]/g, '').toUpperCase();
    if (!pasted) return;
    event.preventDefault();

    let cursor = startIndex;
    for (const char of pasted) {
      while (cursor < totalLetters && revealedLetterIndices.includes(cursor)) {
        cursor += 1;
      }
      if (cursor >= totalLetters) break;
      onChangeLetter(cursor, char);
      cursor += 1;
    }
    focusSlot(Math.min(cursor, totalLetters - 1));
  };

  let runningIndex = 0;

  return (
    <div
      className={`flex flex-wrap items-center justify-center gap-x-5 gap-y-3 ${isShaking ? 'animate-shake' : ''}`}
      onAnimationEnd={onShakeEnd}
      role="group"
      aria-label="Answer letter boxes"
    >
      {words.map((word, wordIdx) => (
        <div key={wordIdx} className="flex items-center gap-1.5 sm:gap-2">
          {Array.from({ length: word.length }).map(() => {
            const index = runningIndex;
            runningIndex += 1;
            const isRevealed = revealedLetterIndices.includes(index);
            const value = letters[index] ?? '';

            let tileStyle =
              'border-stone-300 bg-white text-stone-900 focus:border-stone-900 focus:ring-stone-900/15';
            if (completed) {
              tileStyle = 'border-emerald-500 bg-emerald-50 text-emerald-900';
            } else if (isRevealed) {
              tileStyle =
                'border-teal-400 bg-teal-50 text-teal-900 focus:border-teal-500 focus:ring-teal-500/20';
            } else if (isWrong) {
              tileStyle =
                'border-rose-400 bg-rose-50/70 text-rose-900 focus:border-rose-500 focus:ring-rose-500/20';
            }

            return (
              <input
                key={index}
                ref={(el) => {
                  inputRefs.current[index] = el;
                }}
                type="text"
                inputMode="text"
                autoComplete="off"
                spellCheck={false}
                maxLength={2}
                value={value}
                readOnly={completed || isRevealed}
                aria-label={`Letter ${index + 1} of ${totalLetters}${isRevealed ? ' (revealed)' : ''}`}
                data-revealed={isRevealed ? 'true' : 'false'}
                onChange={(e) => handleInputChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                onPaste={(e) => handlePaste(index, e)}
                className={`h-12 w-10 rounded-xl border-2 text-center text-xl font-bold uppercase shadow-xs outline-none transition focus:ring-4 sm:h-14 sm:w-12 sm:text-2xl ${tileStyle}`}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}
