import { applyEffects, startEffect, tickEffects } from './effects';
import { addTally, emptyTally } from './steps';
import type { Counted, Effect, EffectDraft, Entry, Tally } from './types';

export type Totals = Record<string, Tally>;

export const emptyTotals = (players: string[]): Totals =>
  Object.fromEntries(players.map((player) => [player, emptyTally()]));

export const addCounted = (totals: Totals, counted: Counted[], factor: 1 | -1 = 1): Totals => {
  const next = { ...totals };
  for (const { player, drink } of counted) {
    const sum = addTally(next[player] ?? emptyTally(), drink, factor);
    next[player] = { sips: Math.max(0, sum.sips), shots: Math.max(0, sum.shots), ex: Math.max(0, sum.ex) };
  }
  return next;
};

type Booking = {
  entries: Entry[];
  /** Rules that start now. */
  effects?: EffectDraft[];
  /** One-time rules that were used up on the way. */
  used?: string[];
};

/** Counts the drinks with all active rules applied and moves the rules one card on. */
export function book(
  effects: Effect[],
  { entries, effects: drafts = [], used = [] }: Booking,
  { tick, now = Date.now() }: { tick: boolean; now?: number },
): { counted: Counted[]; effects: Effect[]; ended: Effect[] } {
  const applied = applyEffects(entries, effects);
  const gone = [...used, ...applied.used];
  const remaining = effects.filter((e) => !gone.includes(e.id));
  const { active, ended } = tick ? tickEffects(remaining, now) : { active: remaining, ended: [] };
  const taken = drafts.flatMap((draft) => draft.replaces ?? []);
  const kept = active.filter((e) => !e.replaces || !taken.includes(e.replaces));
  const started = drafts.map((draft, i) => startEffect(draft, `${now}-${i}-${draft.title}`, now));
  return { counted: applied.counted, effects: [...kept, ...started], ended };
}
