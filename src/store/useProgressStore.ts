import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { HintType, QuestionProgress } from '../types/question';
import { getNormalizedAnswer } from '../utils/clue';

export const STORAGE_KEY = 'bens-mc-progress';

export function createEmptyProgress(answerLength: number): QuestionProgress {
  return {
    letters: Array.from({ length: answerLength }, () => ''),
    revealedHints: [],
    revealedLetterIndices: [],
    completed: false,
  };
}

function normalizeLetters(existing: string[] | undefined, answerLength: number): string[] {
  return Array.from({ length: answerLength }, (_, idx) => (existing?.[idx] ?? '').slice(0, 1).toUpperCase());
}

export function getQuestionProgress(
  progressById: Record<number, QuestionProgress>,
  questionId: number,
  answerLength: number,
): QuestionProgress {
  const existing = progressById[questionId];
  if (!existing) {
    return createEmptyProgress(answerLength);
  }
  return {
    letters: normalizeLetters(existing.letters, answerLength),
    revealedHints: existing.revealedHints ?? [],
    revealedLetterIndices: existing.revealedLetterIndices ?? [],
    completed: Boolean(existing.completed),
  };
}

interface ProgressState {
  progressById: Record<number, QuestionProgress>;
  setLetter: (questionId: number, answerLength: number, index: number, value: string) => void;
  revealHint: (questionId: number, answerLength: number, hintType: HintType) => void;
  revealNextLetter: (questionId: number, answer: string) => number | null;
  markCompleted: (questionId: number, answer: string) => void;
  resetQuestion: (questionId: number) => void;
}

export const useProgressStore = create<ProgressState>()(
  persist(
    (set, get) => ({
      progressById: {},

      setLetter: (questionId, answerLength, index, value) => {
        if (index < 0 || index >= answerLength) return;
        const current = getQuestionProgress(get().progressById, questionId, answerLength);
        if (current.completed || current.revealedLetterIndices.includes(index)) return;

        const cleaned = value.replace(/[^a-zA-Z]/g, '').slice(-1).toUpperCase();
        const nextLetters = [...current.letters];
        nextLetters[index] = cleaned;

        set((state) => ({
          progressById: {
            ...state.progressById,
            [questionId]: {
              ...current,
              letters: nextLetters,
            },
          },
        }));
      },

      revealHint: (questionId, answerLength, hintType) => {
        const current = getQuestionProgress(get().progressById, questionId, answerLength);
        if (current.revealedHints.includes(hintType)) return;

        set((state) => ({
          progressById: {
            ...state.progressById,
            [questionId]: {
              ...current,
              revealedHints: [...current.revealedHints, hintType],
            },
          },
        }));
      },

      revealNextLetter: (questionId, answer) => {
        const normalized = getNormalizedAnswer(answer);
        const current = getQuestionProgress(get().progressById, questionId, normalized.length);
        if (current.completed) return null;

        let nextIndex = -1;
        for (let i = 0; i < normalized.length; i += 1) {
          if (!current.revealedLetterIndices.includes(i)) {
            nextIndex = i;
            break;
          }
        }
        if (nextIndex === -1) return null;

        const nextLetters = [...current.letters];
        nextLetters[nextIndex] = normalized[nextIndex];

        set((state) => ({
          progressById: {
            ...state.progressById,
            [questionId]: {
              ...current,
              letters: nextLetters,
              revealedLetterIndices: [...current.revealedLetterIndices, nextIndex],
            },
          },
        }));

        return nextIndex;
      },

      markCompleted: (questionId, answer) => {
        const normalized = getNormalizedAnswer(answer);
        const current = getQuestionProgress(get().progressById, questionId, normalized.length);

        set((state) => ({
          progressById: {
            ...state.progressById,
            [questionId]: {
              ...current,
              letters: normalized.split(''),
              completed: true,
            },
          },
        }));
      },

      resetQuestion: (questionId) => {
        set((state) => {
          const next = { ...state.progressById };
          delete next[questionId];
          return { progressById: next };
        });
      },
    }),
    {
      name: STORAGE_KEY,
    },
  ),
);
