import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import confetti from 'canvas-confetti';
import { ArrowLeft, CheckCircle2, RotateCcw, Sparkles, XCircle } from 'lucide-react';
import { getQuestionById } from '../data/questions';
import { getQuestionProgress, useProgressStore } from '../store/useProgressStore';
import { getNormalizedAnswer } from '../utils/clue';
import { ClueDisplay } from '../components/ClueDisplay';
import { AnswerGrid } from '../components/AnswerGrid';
import { HintsMenu } from '../components/HintsMenu';
import { ConfirmResetDialog } from '../components/ConfirmResetDialog';

function launchConfetti() {
  try {
    void confetti({
      particleCount: 110,
      spread: 70,
      origin: { y: 0.6 },
    });
  } catch {
    // Ignore canvas unavailability in headless test environments.
  }
}

export function QuestionPage() {
  const { id } = useParams();
  const questionId = Number(id);
  const question = Number.isInteger(questionId) ? getQuestionById(questionId) : undefined;

  const progressById = useProgressStore((state) => state.progressById);
  const setLetter = useProgressStore((state) => state.setLetter);
  const revealHint = useProgressStore((state) => state.revealHint);
  const revealNextLetter = useProgressStore((state) => state.revealNextLetter);
  const markCompleted = useProgressStore((state) => state.markCompleted);
  const resetQuestion = useProgressStore((state) => state.resetQuestion);

  const [isWrong, setIsWrong] = useState(false);
  const [isShaking, setIsShaking] = useState(false);
  const [feedback, setFeedback] = useState<'idle' | 'incomplete' | 'wrong'>('idle');
  const [confirmOpen, setConfirmOpen] = useState(false);

  if (!question) {
    return (
      <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center px-4 text-center">
        <h1 className="text-2xl font-bold text-stone-900">Question not found</h1>
        <p className="mt-2 text-stone-600">We couldn&apos;t find a clue with that number.</p>
        <Link
          to="/"
          className="mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-stone-900 px-5 text-sm font-semibold text-white transition hover:bg-stone-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to questions
        </Link>
      </main>
    );
  }

  const normalizedAnswer = getNormalizedAnswer(question.answer);
  const progress = getQuestionProgress(progressById, question.id, normalizedAnswer.length);

  const handleChangeLetter = (index: number, value: string) => {
    setIsWrong(false);
    setFeedback('idle');
    setLetter(question.id, normalizedAnswer.length, index, value);
  };

  const triggerWrong = (reason: 'incomplete' | 'wrong') => {
    setIsWrong(true);
    setFeedback(reason);
    setIsShaking(false);
    requestAnimationFrame(() => setIsShaking(true));
  };

  const handleCheck = () => {
    if (progress.completed) return;
    const guess = progress.letters.join('').toUpperCase();
    if (guess.length < normalizedAnswer.length) {
      triggerWrong('incomplete');
      return;
    }
    if (guess === normalizedAnswer) {
      setIsWrong(false);
      setIsShaking(false);
      setFeedback('idle');
      markCompleted(question.id, question.answer);
      launchConfetti();
      return;
    }
    triggerWrong('wrong');
  };

  const handleConfirmReset = () => {
    resetQuestion(question.id);
    setIsWrong(false);
    setIsShaking(false);
    setFeedback('idle');
    setConfirmOpen(false);
  };

  return (
    <main className="mx-auto min-h-screen max-w-2xl px-4 py-6 sm:px-6 sm:py-10">
      <nav className="mb-6 flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-sm font-semibold text-stone-700 transition hover:bg-stone-200/60 hover:text-stone-950"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Link>
        <span className="rounded-full bg-stone-200/70 px-3 py-1 text-xs font-bold text-stone-700">
          Clue #{question.id}
        </span>
      </nav>

      <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-10">
        <ClueDisplay question={question} revealedHints={progress.revealedHints} />

        <div className="mt-8 sm:mt-10">
          <AnswerGrid
            answer={question.answer}
            letters={progress.letters}
            revealedLetterIndices={progress.revealedLetterIndices}
            completed={progress.completed}
            isWrong={isWrong}
            isShaking={isShaking}
            onShakeEnd={() => setIsShaking(false)}
            onChangeLetter={handleChangeLetter}
            onSubmit={handleCheck}
          />
        </div>

        <div className="mt-6 min-h-7 text-center" aria-live="polite">
          {progress.completed && (
            <p className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3.5 py-1 text-sm font-semibold text-emerald-800">
              <Sparkles className="h-4 w-4" />
              Correct! Nice solve.
            </p>
          )}
          {!progress.completed && feedback === 'wrong' && (
            <p className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-3.5 py-1 text-sm font-semibold text-rose-800">
              <XCircle className="h-4 w-4" />
              Not quite — try again!
            </p>
          )}
          {!progress.completed && feedback === 'incomplete' && (
            <p className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3.5 py-1 text-sm font-semibold text-amber-800">
              Fill in all letters before checking.
            </p>
          )}
        </div>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-center sm:gap-3">
          <HintsMenu
            question={question}
            revealedHints={progress.revealedHints}
            revealedLetterCount={progress.revealedLetterIndices.length}
            totalLetters={normalizedAnswer.length}
            completed={progress.completed}
            onRevealHint={(hintType) => revealHint(question.id, normalizedAnswer.length, hintType)}
            onRevealNextLetter={() => {
              setIsWrong(false);
              setFeedback('idle');
              revealNextLetter(question.id, question.answer);
            }}
          />

          <button
            type="button"
            onClick={handleCheck}
            disabled={progress.completed}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-stone-900 px-6 text-sm font-semibold text-white shadow-xs transition hover:bg-stone-800 disabled:cursor-default disabled:bg-emerald-600 sm:w-auto"
          >
            {progress.completed ? (
              <>
                <CheckCircle2 className="h-4 w-4" />
                Solved
              </>
            ) : (
              'Check'
            )}
          </button>

          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-700 shadow-xs transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 sm:w-auto"
          >
            <RotateCcw className="h-4 w-4" />
            Reset
          </button>
        </div>
      </section>

      <ConfirmResetDialog
        open={confirmOpen}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={handleConfirmReset}
      />
    </main>
  );
}
