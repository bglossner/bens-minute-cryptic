import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import confetti from 'canvas-confetti';
import { App } from './App';
import { STORAGE_KEY, useProgressStore } from './store/useProgressStore';
import { questions } from './data/questions';

function resetAppState() {
  localStorage.clear();
  useProgressStore.setState({ progressById: {} });
  window.location.hash = '#/';
  vi.clearAllMocks();
}

describe("Ben's Minute Cryptics UI", () => {
  beforeEach(() => {
    resetAppState();
  });

  it('renders the home page with numbered truncated clues and navigates to a question', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByText(/ben's minute cryptics/i)).toBeInTheDocument();
    expect(screen.getByText('1.')).toBeInTheDocument();
    expect(screen.getByText('Fast-moving waters are not odd at…')).toBeInTheDocument();
    expect(screen.getByText('(5, 5)')).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: /1\. fast-moving waters/i }));

    expect(window.location.hash).toBe('#/question/1');
    expect(screen.getByText('(5, 5)')).toBeInTheDocument();
    expect(screen.getAllByRole('textbox')).toHaveLength(10);
  });

  it('reveals indicator, fodder, definition highlights and letters left-to-right on Q9', async () => {
    const user = userEvent.setup();
    window.location.hash = '#/question/9';
    render(<App />);

    await user.click(screen.getByRole('button', { name: /hints/i }));
    await user.click(screen.getByRole('menuitem', { name: /show indicator/i }));
    await user.click(screen.getByRole('menuitem', { name: /show fodder/i }));
    await user.click(screen.getByRole('menuitem', { name: /show definition/i }));

    const highlighted = Array.from(document.querySelectorAll('mark')).map((el) => ({
      type: el.getAttribute('data-hint-type'),
      text: el.textContent,
    }));

    expect(highlighted).toEqual([
      { type: 'fodder', text: 'Seniors' },
      { type: 'definition', text: 'sparkles' },
      { type: 'indicator', text: 'once joined by' },
      { type: 'fodder', text: 'him and me' },
    ]);

    const revealLetterBtn = screen.getByRole('menuitem', { name: /reveal next letter/i });
    await user.click(revealLetterBtn);
    await user.click(revealLetterBtn);

    const boxes = screen.getAllByRole('textbox');
    expect(boxes[0]).toHaveValue('S');
    expect(boxes[0]).toHaveAttribute('data-revealed', 'true');
    expect(boxes[1]).toHaveValue('H');
    expect(boxes[1]).toHaveAttribute('data-revealed', 'true');
    expect(boxes[2]).toHaveValue('');

    const persisted = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
    expect(persisted.state.progressById[9].revealedHints).toEqual([
      'indicator',
      'fodder',
      'definition',
    ]);
    expect(persisted.state.progressById[9].revealedLetterIndices).toEqual([0, 1]);
  });

  it('renders nested fodder highlights inside definition and a square symbol on Q15', async () => {
    const user = userEvent.setup();
    window.location.hash = '#/question/15';
    render(<App />);

    await user.click(screen.getByRole('button', { name: /hints/i }));
    await user.click(screen.getByRole('menuitem', { name: /show fodder/i }));
    await user.click(screen.getByRole('menuitem', { name: /show definition/i }));

    const defMark = document.querySelector('mark[data-hint-type="definition"]');
    expect(defMark).not.toBeNull();
    expect(defMark?.textContent).toBe('1/2 10 □d');

    const nestedFodder = Array.from(
      defMark?.querySelectorAll('mark[data-hint-type="fodder"][data-nested="true"]') ?? [],
    ).map((el) => el.textContent);
    expect(nestedFodder).toEqual(['10', '□']);

    expect(screen.getByLabelText('square')).toHaveAttribute('data-symbol', 'square');
  });

  it('shows feedback for wrong answers, celebrates correct answers, and marks completion on home', async () => {
    const user = userEvent.setup();
    window.location.hash = '#/question/13';
    render(<App />);

    const boxes = screen.getAllByRole('textbox');
    await user.click(boxes[0]);
    await user.keyboard('nope');

    await user.click(screen.getByRole('button', { name: /^check$/i }));
    expect(screen.getByText(/not quite/i)).toBeInTheDocument();
    expect(confetti).not.toHaveBeenCalled();

    for (let i = 3; i >= 0; i -= 1) {
      await user.click(boxes[i]);
      await user.keyboard('{Backspace}');
    }

    await user.click(boxes[0]);
    await user.keyboard('acid');
    await user.click(screen.getByRole('button', { name: /^check$/i }));

    expect(screen.getByText(/correct!/i)).toBeInTheDocument();
    expect(confetti).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('link', { name: /back/i }));
    expect(screen.getByLabelText('Completed')).toBeInTheDocument();
    expect(screen.getByText(`1 of ${questions.length} solved`)).toBeInTheDocument();
  });

  it('asks for confirmation before resetting and clears saved progress on confirm', async () => {
    const user = userEvent.setup();
    window.location.hash = '#/question/9';
    render(<App />);

    const boxes = screen.getAllByRole('textbox');
    await user.click(boxes[0]);
    await user.keyboard('sh');

    await user.click(screen.getByRole('button', { name: /hints/i }));
    await user.click(screen.getByRole('menuitem', { name: /show indicator/i }));
    await user.keyboard('{Escape}');

    await user.click(screen.getByRole('button', { name: /reset/i }));
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /cancel/i }));

    expect(screen.getAllByRole('textbox')[0]).toHaveValue('S');
    expect(document.querySelectorAll('mark')).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: /reset/i }));
    const confirmDialog = screen.getByRole('dialog');
    await user.click(within(confirmDialog).getByRole('button', { name: /^reset$/i }));

    expect(screen.getAllByRole('textbox')[0]).toHaveValue('');
    expect(screen.getAllByRole('textbox')[1]).toHaveValue('');
    expect(document.querySelectorAll('mark')).toHaveLength(0);

    const persisted = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
    expect(persisted.state.progressById[9]).toBeUndefined();
  });

  it('hides irrelevant hint types in the hints menu', async () => {
    const user = userEvent.setup();
    window.location.hash = '#/question/13';
    render(<App />);

    await user.click(screen.getByRole('button', { name: /hints/i }));
    expect(screen.getByRole('menuitem', { name: /show definition/i })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: /show indicator/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: /show fodder/i })).not.toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /reveal next letter/i })).toBeInTheDocument();
  });
});
