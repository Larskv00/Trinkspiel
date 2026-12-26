import type { BoardAction, Drink, EffectDraft, Outcome, Step, Tally } from './types';

export const emptyTally = (): Tally => ({ sips: 0, shots: 0, ex: 0 });

export function toTally(drink: Drink): Tally {
  return { sips: drink.sips ?? 0, shots: drink.shots ?? 0, ex: drink.ex ?? 0 };
}

export function addTally(a: Tally, b: Drink, factor = 1): Tally {
  return {
    sips: a.sips + (b.sips ?? 0) * factor,
    shots: a.shots + (b.shots ?? 0) * factor,
    ex: a.ex + (b.ex ?? 0) * factor,
  };
}

export const isNothing = (drink: Drink) => !drink.sips && !drink.shots && !drink.ex;

const unique = (names: string[]) => [...new Set(names)];
const list = (who: string | string[]) => unique(Array.isArray(who) ? who : [who]);

// --------------------------------------------------------------- builders ---

/** A plain number means sips. */
export const drink = (who: string | string[], what: number | Drink): Step => ({
  kind: 'drink',
  players: list(who),
  drink: typeof what === 'number' ? { sips: what } : what,
});

export const give = (
  by: string | undefined,
  sips: number,
  to: string[],
  options: { ask?: string; minPlayers?: number; maxPlayers?: number; none?: string } = {},
): Step => ({ kind: 'give', by, sips, to: unique(to).filter((p) => p !== by), ...options });

export const pickOne = (
  ask: string,
  from: string[],
  then: (player: string) => Step[],
  options: { hint?: string; none?: string } = {},
): Step => ({
  kind: 'pick',
  ask,
  from: unique(from),
  count: 1,
  then: (picked) => (picked.length ? then(picked[0]) : []),
  ...options,
});

export const pickMany = (
  ask: string,
  from: string[],
  then: (players: string[]) => Step[],
  options: { hint?: string; none: string },
): Step => ({ kind: 'pick', ask, from: unique(from), count: 'any', then, ...options });

export const effect = (draft: EffectDraft): Step => ({ kind: 'effect', effect: draft });

export const outcome = (label: string, ...steps: Step[]): Outcome => ({ label, steps });

// ------------------------------------------------------------- descriptions ---

const isOneGlass = (what: Drink) => what.ex === 1 && !what.sips && !what.shots;

/** "trinkt 3 Schlücke", for one person. */
export const drinks = (what: Drink) => (isOneGlass(what) ? 'ext das Glas' : `trinkt ${drinkText(what)}`);
/** "trinken 3 Schlücke", for several. */
export const drinkAll = (what: Drink) => (isOneGlass(what) ? 'exen ihr Glas' : `trinken ${drinkText(what)}`);

export function sipsText(count: number): string {
  return `${count} ${count === 1 ? 'Schluck' : 'Schlücke'}`;
}

export function drinkText(what: Drink): string {
  const parts: string[] = [];
  if (what.ex) parts.push(what.ex === 1 ? 'ein Glas auf ex' : `${what.ex} Gläser auf ex`);
  if (what.shots) parts.push(what.shots === 1 ? 'einen Shot' : `${what.shots} Shots`);
  if (what.sips) parts.push(sipsText(what.sips));
  return parts.join(' und ');
}

export const clockText = (now: Date) =>
  `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} Uhr`;

export function nameList(names: string[]): string {
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} und ${names[names.length - 1]}`;
}

/** "Alle", "Alle außer Max", "Max und Anna" - whatever is shortest. */
export function groupText(names: string[], everyone: string[]): string {
  if (everyone.length > 1 && names.length === everyone.length) return 'Alle';
  const missing = everyone.filter((p) => !names.includes(p));
  if (missing.length === 1 && names.length > 1) return `Alle außer ${missing[0]}`;
  if (names.length > 3) return `${names.length} Leute`;
  return nameList(names);
}

/** One short line for the button: what will be counted when it is tapped. */
export function describe(steps: Step[], everyone: string[]): string {
  const parts: string[] = [];
  for (const step of steps) {
    if (step.kind === 'drink' && !isNothing(step.drink)) {
      const who = groupText(step.players, everyone);
      parts.push(`${who} ${step.players.length > 1 ? drinkAll(step.drink) : drinks(step.drink)}`);
    } else if (step.kind === 'give') {
      parts.push(step.by ? `${step.by} verteilt ${sipsText(step.sips)}` : `${sipsText(step.sips)} verteilen`);
    } else if (step.kind === 'effect') {
      parts.push(step.effect.title);
    } else if (step.kind === 'board' && step.action.kind !== 'youngest') {
      parts.push(boardText(step.action));
    }
  }
  return parts.join(', ');
}

function boardText(action: Exclude<BoardAction, { kind: 'youngest' }>): string {
  switch (action.kind) {
    case 'move': {
      const count = Math.abs(action.by);
      return `${count} ${count === 1 ? 'Feld' : 'Felder'} ${action.by < 0 ? 'zurück' : 'vor'}`;
    }
    case 'go':
      return action.to === 0 ? 'zurück auf Start' : `zurück auf Feld ${action.to}`;
    case 'swap':
      return `Platz tauschen mit ${action.other}`;
    case 'sit-out':
      return 'Nächste Runde aussetzen';
    case 'roll-again':
      return 'Nochmal würfeln';
    case 'joker':
      return 'streicht später eine Strafe';

  }
}
