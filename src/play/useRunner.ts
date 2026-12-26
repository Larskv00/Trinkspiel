import { useState } from 'react';
import { answerRun, isFinished, startRun, type Answer, type Run } from './run';
import type { Effect, Outcome, Step } from './types';

export type Runner = {
  /** The tapped button and its open question; null while the buttons are shown. */
  run: Run | null;
  start: (outcome: Outcome) => void;
  answer: (answer: Answer) => void;
  /** Back to where the card started. Missing as long as nothing was tapped. */
  back?: () => void;
  /** The question belongs to the button that was just tapped, so wheels and dice start by themselves. */
  autoplay: boolean;
  /** Changes with every card and every question, so each one starts fresh. */
  id: string;
};

type State = { key: string; run: Run | null; opened: 'card' | 'button' | 'answer'; step: number };

type Props = {
  /** Changes with every card. */
  taskKey: string;
  outcomes: Outcome[];
  players: string[];
  effects: Effect[];
  onFinish: (run: Run) => void;
};

/** Leads through the questions of a card and hands over the result. */
export function useRunner({ taskKey, outcomes, players, effects, onFinish }: Props): Runner {
  const world = { players, effects };
  const open = (step = 0): State => ({
    key: taskKey,
    run: openingRun(outcomes, world),
    opened: 'card',
    step,
  });
  const [state, setState] = useState<State>(open);
  const fresh = state.key === taskKey;
  if (!fresh) setState(open());

  const go = (run: Run, opened: State['opened']) => {
    if (isFinished(run)) onFinish(run);
    else setState({ key: taskKey, run, opened, step: state.step + 1 });
  };

  return {
    run: fresh ? state.run : null,
    start: (outcome) => go(startRun(outcome, world), 'button'),
    answer: (answer) => state.run && go(answerRun(state.run, answer, world), 'answer'),
    back: state.run && state.opened !== 'card' ? () => setState(open(state.step + 1)) : undefined,
    autoplay: state.opened === 'button',
    id: `${taskKey}/${fresh ? state.step : 0}`,
  };
}

/** A card with one button that only leads to a question shows the question right away. */
function openingRun(outcomes: Outcome[], world: { players: string[]; effects: Effect[] }): Run | null {
  if (outcomes.length !== 1 || !outcomes[0].steps[0] || !ASKS.has(outcomes[0].steps[0].kind)) return null;
  const run = startRun(outcomes[0], world);
  return isFinished(run) ? null : run;
}

const ASKS = new Set<Step['kind']>([
  'pick',
  'give',
  'number',
  'each',
  'count',
  'slot',
  'coin',
  'timer',
  'dice',
  'roll-off',
  'reveal',
  'confirm',
]);
