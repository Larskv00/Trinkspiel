import { isNothing, pickMany, pickOne, sipsText } from './steps';
import type { BoardAction, Effect, EffectDraft, Entry, Outcome, Step } from './types';

/** Steps that need a tap from the players before the card can go on. */
export type Question = Exclude<Step, { kind: 'drink' | 'effect' | 'rewrite' | 'board' | 'clock' }>;

/** The progress of one tapped button: what is already settled and what is still to be asked. */
export type Run = {
  outcome: Outcome;
  question: Question | null;
  queue: Step[];
  entries: Entry[];
  effects: EffectDraft[];
  board: BoardAction[];
  /** One-time effects that were used up on the way. */
  used: string[];
  gives: { by?: string; sips: number }[];
  revealed: boolean;
  asked: string[];
};

export type Answer =
  | { kind: 'pick'; players: string[] }
  | { kind: 'give'; amounts: Record<string, number> }
  | { kind: 'number'; value: number }
  | { kind: 'each'; amounts: Record<string, number> }
  | { kind: 'count'; taps: Record<string, number> }
  | { kind: 'coin'; heads: boolean }
  | { kind: 'timer'; made: boolean }
  | { kind: 'roll-off'; highest: string }
  | { kind: 'ok' };

type World = { players: string[]; effects: Effect[]; now?: Date };

export function startRun(outcome: Outcome, world: World): Run {
  return advance(
    {
      outcome,
      question: null,
      queue: outcome.steps,
      entries: [],
      effects: [],
      board: [],
      used: [],
      gives: [],
      revealed: false,
      asked: [],
    },
    world,
  );
}

/** Works through everything that needs no input and stops at the next question. */
function advance(run: Run, world: World): Run {
  let r: Run = { ...run, question: null };
  for (;;) {
    const [step, ...queue] = r.queue;
    if (!step) {
      const extra = followUps(r, world);
      if (!extra) return r;
      r = { ...r, asked: [...r.asked, extra.id], queue: extra.steps };
      continue;
    }
    r = { ...r, queue };
    switch (step.kind) {
      case 'drink':
        r = { ...r, entries: [...r.entries, ...step.players.map((player) => ({ player, drink: step.drink, fine: step.fine }))] };
        break;
      case 'effect':
        r = { ...r, effects: [...r.effects, step.effect] };
        break;
      case 'board':
        r = { ...r, board: [...r.board, step.action] };
        break;
      case 'clock':
        r = { ...r, queue: [...step.then(world.now ?? new Date()), ...queue] };
        break;
      case 'rewrite':
        r = { ...r, entries: step.rewrite(r.entries) };
        break;
      case 'pick':
        // Nothing to choose from: do not ask.
        if (step.from.length === 0 || (step.count !== 'any' && step.from.length <= step.count && !step.none)) {
          r = { ...r, queue: [...step.then(step.from), ...queue] };
        } else return { ...r, question: step };
        break;
      case 'give': {
        const triple = world.effects.find((e) => e.modifier?.kind === 'triple-give' && e.modifier.player === step.by && !r.used.includes(e.id));
        const sips = triple ? step.sips * 3 : step.sips;
        if (triple) r = { ...r, used: [...r.used, triple.id] };
        if (sips <= 0 || step.to.length === 0) break;
        r = { ...r, gives: [...r.gives, { by: step.by, sips }] };
        if (step.to.length === 1 && !step.none) r = { ...r, entries: [...r.entries, { player: step.to[0], drink: { sips } }] };
        else return { ...r, question: { ...step, sips } };
        break;
      }
      default:
        return { ...r, question: step };
    }
  }
}

export function answerRun(run: Run, answer: Answer, world: World): Run {
  const q = run.question;
  if (!q) return run;
  const next = (steps: Step[], entries: Entry[] = []): Run =>
    advance({ ...run, queue: [...steps, ...run.queue], entries: [...run.entries, ...entries] }, world);

  if (q.kind === 'pick' && answer.kind === 'pick') return next(q.then(answer.players));
  if ((q.kind === 'number' || q.kind === 'slot' || q.kind === 'dice') && answer.kind === 'number') {
    return next(q.then(answer.value));
  }
  if (q.kind === 'timer' && answer.kind === 'timer') return next(answer.made ? q.made : q.failed);
  if (q.kind === 'roll-off' && answer.kind === 'roll-off') return next(q.then(answer.highest));
  if (q.kind === 'coin' && answer.kind === 'coin') return next(answer.heads ? q.heads : q.tails);
  if ((q.kind === 'give' && answer.kind === 'give') || (q.kind === 'each' && answer.kind === 'each')) {
    return next([], amountsToEntries(answer.amounts));
  }
  if (q.kind === 'count' && answer.kind === 'count') {
    const entries = amountsToEntries(answer.taps, q.sips);
    const total = entries.reduce((sum, e) => sum + (e.drink.sips ?? 0), 0);
    return next([], q.withPlayer && total > 0 ? [...entries, { player: q.withPlayer, drink: { sips: total } }] : entries);
  }
  if (q.kind === 'reveal' && answer.kind === 'ok') return advance({ ...run, revealed: true }, world);
  if (q.kind === 'confirm' && answer.kind === 'ok') return next([]);
  return run;
}

export const isFinished = (run: Run) => run.question === null && run.queue.length === 0;

const amountsToEntries = (amounts: Record<string, number>, factor = 1): Entry[] =>
  Object.entries(amounts)
    .filter(([, amount]) => amount > 0)
    .map(([player, amount]) => ({ player, drink: { sips: amount * factor } }));

/** Rules that let somebody decide each time drinks are handed out. */
function followUps(run: Run, world: World): { id: string; steps: Step[] } | null {
  for (const e of world.effects) {
    const m = e.modifier;
    if (!m) continue;

    if (m.kind === 'avenger') {
      const index = run.gives.findIndex((g, i) => g.by !== m.player && !run.asked.includes(`${e.id}-${i}`));
      if (index < 0) continue;
      const { by, sips } = run.gives[index];
      return {
        id: `${e.id}-${index}`,
        steps: [
          pickOne(
            by ? `Rächer ${m.player}: Muss ${by} die ${sipsText(sips)} auch trinken?` : `Rächer ${m.player}: Wer hat verteilt und trinkt mit?`,
            by ? [by] : world.players.filter((p) => p !== m.player),
            (player) => [{ kind: 'drink', players: [player], drink: { sips } }],
            { none: 'Nein, reicht so' },
          ),
        ],
      };
    }

    if (run.asked.includes(e.id)) continue;
    const drinkers = [...new Set(run.entries.filter((x) => x.drink.sips).map((x) => x.player))];

    if (m.kind === 'mirror' && drinkers.includes(m.player)) {
      const sips = run.entries.filter((x) => x.player === m.player).reduce((sum, x) => sum + (x.drink.sips ?? 0), 0);
      return {
        id: e.id,
        steps: [
          pickOne(
            `Zauberspiegel: Auf wen überträgt ${m.player} die ${sipsText(sips)}?`,
            world.players.filter((p) => p !== m.player),
            (player) => [
              {
                kind: 'rewrite',
                rewrite: (entries) => [
                  ...entries
                    .map((x) => (x.player === m.player ? { ...x, drink: { ...x.drink, sips: 0 } } : x))
                    .filter((x) => !isNothing(x.drink)),
                  { player, drink: { sips } },
                ],
              },
            ],
            { none: `${m.player} trinkt selbst` },
          ),
        ],
      };
    }

    if (m.kind === 'caesar') {
      const judged = drinkers.filter((p) => p !== m.player);
      if (judged.length === 0) continue;
      return {
        id: e.id,
        steps: [
          pickMany(`Caesar ${m.player}: Daumen hoch für wen?`, judged, (spared) => [
            {
              kind: 'rewrite',
              rewrite: (entries) =>
                entries
                  .map((x) =>
                    judged.includes(x.player)
                      ? { ...x, drink: { ...x.drink, sips: spared.includes(x.player) ? 0 : (x.drink.sips ?? 0) * 2 } }
                      : x,
                  )
                  .filter((x) => !isNothing(x.drink)),
            },
          ], { hint: 'Die anderen trinken doppelt', none: 'Daumen runter für alle' }),
        ],
      };
    }
  }
  return null;
}
