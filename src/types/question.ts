export type HintType = 'indicator' | 'fodder' | 'definition';

export interface Question {
  id: number;
  clue: string;
  answer: string;
  indicators?: string[];
  fodder?: string[];
  definition?: string[];
}

export interface QuestionProgress {
  letters: string[];
  revealedHints: HintType[];
  revealedLetterIndices: number[];
  completed: boolean;
}
