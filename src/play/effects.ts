import { emptyTally, isNothing, toTally } from './steps';
import type { Counted, Effect, EffectDraft, Entry, Modifier, Tally } from './types';

type Portion = Tally & { notes: string[] };

const modifiers = <K extends Modifier['kind']>(effects: Effect[], kind: K) =>
  effects.flatMap((e) =>
    e.modifier?.kind === kind ? [{ id: e.id, modifier: e.modifier as Extract<Modifier, { kind: K }> }] : [],
  );

/**
 * Turns what the card says into what is really drunk, by applying every active
 * rule. Order matters: first who drinks along, then who drinks instead, and
 * only then doubling - so "drinks double" always hits the one who drinks.
 */
export function applyEffects(entries: Entry[], effects: Effect[]): { counted: Counted[]; used: string[] } {
  const portions = new Map<string, Portion>();
  const used: string[] = [];
  const at = (player: string) => {
    if (!portions.has(player)) portions.set(player, { ...emptyTally(), notes: [] });
    return portions.get(player)!;
  };

  for (const { player, drink } of entries) {
    if (isNothing(drink)) continue;
    const amount = toTally(drink);
    const p = at(player);
    p.sips += amount.sips;
    p.shots += amount.shots;
    p.ex += amount.ex;
  }

  // Drinking along only ever copies what the card itself handed out.
  const asDealt = new Map([...portions].map(([player, p]) => [player, { ...p }]));
  const copy = (from: string[], to: string, sipsOnly: boolean, note: string) => {
    if (asDealt.has(to)) return;
    const sources = from.flatMap((f) => (f !== to && asDealt.has(f) ? [asDealt.get(f)!] : []));
    if (sources.length === 0) return;
    const p = at(to);
    const before = p.sips + p.shots + p.ex;
    p.sips = Math.max(p.sips, ...sources.map((s) => s.sips));
    if (!sipsOnly) {
      p.shots = Math.max(p.shots, ...sources.map((s) => s.shots));
      p.ex = Math.max(p.ex, ...sources.map((s) => s.ex));
    }
    if (p.sips + p.shots + p.ex > before) p.notes.push(note);
  };
  for (const { modifier } of modifiers(effects, 'together')) {
    for (const member of modifier.players) copy(modifier.players, member, !!modifier.sipsOnly, 'trinkt mit');
  }
  for (const { modifier } of modifiers(effects, 'follow')) {
    copy([modifier.leader], modifier.follower, false, `trinkt mit ${modifier.leader}`);
  }

  if (modifiers(effects, 'double-odd').length > 0) {
    for (const p of portions.values()) {
      if (p.sips % 2 === 1) {
        p.sips *= 2;
        p.notes.push('ungerade, also doppelt');
      }
    }
  }

  const beforeStandIn = new Map([...portions].map(([player, p]) => [player, p.sips]));
  const replaced = new Set<string>();
  for (const { id, modifier } of modifiers(effects, 'stand-in')) {
    const sips = beforeStandIn.get(modifier.from) ?? 0;
    if (sips === 0 || replaced.has(modifier.from)) continue;
    replaced.add(modifier.from);
    at(modifier.from).sips -= sips;
    const p = at(modifier.to);
    p.sips += sips;
    p.notes.push(`für ${modifier.from}`);
    if (modifier.once) used.push(id);
  }

  for (const { modifier } of modifiers(effects, 'immune')) {
    const p = portions.get(modifier.player);
    if (!p || isNothing(p)) continue;
    Object.assign(p, emptyTally());
    p.notes = ['ist immun'];
  }

  const doubled = new Set<string>();
  for (const { id, modifier } of modifiers(effects, 'double')) {
    const p = portions.get(modifier.player);
    if (!p || p.sips === 0) continue;
    if (!doubled.has(modifier.player)) {
      doubled.add(modifier.player);
      p.sips *= 2;
      p.notes.push('doppelt');
    }
    if (modifier.once) used.push(id);
  }

  for (const { modifier } of modifiers(effects, 'black-hole')) {
    const victims = [...portions].filter(([player, p]) => player !== modifier.player && p.sips > 0);
    if (victims.length === 0) continue;
    for (const [, p] of victims) p.sips -= 1;
    const hole = at(modifier.player);
    hole.sips += victims.length;
    hole.notes.push('schwarzes Loch');
  }

  const counted = [...portions]
    .filter(([, p]) => !isNothing(p) || p.notes.includes('ist immun'))
    .map(([player, { notes, ...drink }]) => ({ player, drink, notes }));
  return { counted, used };
}

/** One card (or turn) further: ages all effects and returns the ones that just ran out. */
export function tickEffects(effects: Effect[], now: number): { active: Effect[]; ended: Effect[] } {
  const active: Effect[] = [];
  const ended: Effect[] = [];
  for (const e of effects) {
    const aged = e.left === undefined ? e : { ...e, left: e.left - 1 };
    const over = (aged.left !== undefined && aged.left <= 0) || (aged.endsAt !== undefined && aged.endsAt <= now);
    (over ? ended : active).push(aged);
  }
  return { active, ended };
}

export function startEffect(draft: EffectDraft, id: string, now: number): Effect {
  return {
    ...draft,
    id,
    left: draft.lasts,
    endsAt: draft.minutes === undefined ? undefined : now + draft.minutes * 60_000,
  };
}

/** Even split of `total`, leftovers go to the first ones. */
export function splitEvenly(total: number, players: string[]): Record<string, number> {
  const base = Math.floor(total / players.length);
  const rest = total % players.length;
  return Object.fromEntries(players.map((p, i) => [p, base + (i < rest ? 1 : 0)]));
}
