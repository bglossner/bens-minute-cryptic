import { Link } from 'react-router-dom';
import { CheckCircle2, ChevronRight } from 'lucide-react';
import { questions } from '../data/questions';
import { useProgressStore } from '../store/useProgressStore';
import { formatEnumeration, truncateClue } from '../utils/clue';
import { SquareText } from '../components/SquareText';

export function HomePage() {
  const progressById = useProgressStore((state) => state.progressById);
  const completedCount = questions.filter((q) => progressById[q.id]?.completed).length;

  return (
    <main className="mx-auto min-h-screen max-w-2xl px-4 py-10 sm:px-6 sm:py-14">
      <header className="mb-8 space-y-2 text-center sm:text-left">
        <p className="text-xs font-semibold uppercase tracking-widest text-violet-700">
          Ben&apos;s Minute Cryptics
        </p>
        <h1 className="text-3xl font-extrabold tracking-tight text-stone-900 sm:text-4xl">
          Daily-style cryptic clues
        </h1>
        <p className="text-base text-stone-600">
          Pick a clue below to solve it with optional indicator, fodder, definition, and letter
          hints. Progress saves automatically in your browser.
        </p>
        <p className="pt-1 text-sm font-medium text-stone-500">
          {completedCount} of {questions.length} solved
        </p>
      </header>

      <section aria-label="Questions list">
        <ul className="space-y-3">
          {questions.map((question, index) => {
            const isCompleted = Boolean(progressById[question.id]?.completed);
            const number = index + 1;

            return (
              <li key={question.id}>
                <Link
                  to={`/question/${question.id}`}
                  className={`group flex items-center gap-3 rounded-2xl border p-4 shadow-xs transition sm:gap-4 sm:p-5 ${
                    isCompleted
                      ? 'border-emerald-200 bg-emerald-50/70 hover:border-emerald-300 hover:bg-emerald-50'
                      : 'border-stone-200 bg-white hover:border-stone-400 hover:shadow-sm'
                  }`}
                >
                  <span className="w-7 shrink-0 text-sm font-bold text-stone-400">{number}.</span>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-base font-semibold text-stone-900 sm:text-lg">
                      <SquareText text={truncateClue(question.clue)} />
                    </p>
                    <p className="text-xs font-medium text-stone-500">
                      {formatEnumeration(question.answer)}
                    </p>
                  </div>

                  {isCompleted && (
                    <span
                      className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800"
                      aria-label="Completed"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span className="hidden sm:inline">Solved</span>
                    </span>
                  )}

                  <ChevronRight className="h-5 w-5 shrink-0 text-stone-400 transition group-hover:translate-x-0.5 group-hover:text-stone-700" />
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}
