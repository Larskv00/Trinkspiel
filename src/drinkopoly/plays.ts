import { drink, drinkAll, drinks, effect, give, outcome, pickMany, pickOne } from '../play/steps';
import type { BoardAction, Drink, EffectDraft, Outcome, Step } from '../play/types';

/** The situation on the board when a pawn lands. */
export type Turn = {
  /** Whose turn it is. */
  name: string;
  players: string[];
  left: string;
  right: string;
  /** Leaders and tail-enders; several names when they are level. */
  first: string[];
  last: string[];
  /** Sips for a refused task, from the settings. */
  penalty: number;
  /** Once somebody was picked as the youngest, nobody has to ask again. */
  youngest: string | null;
};

export type TurnPlay = (turn: Turn) => Outcome[];

export const EX: Drink = { ex: 1 };
export const SHOT: Drink = { shots: 1 };

export const nothing = (label = 'Weiter'): Outcome => ({ label, steps: [] });

export const others = (turn: Turn) => turn.players.filter((p) => p !== turn.name);

export const board = (action: BoardAction): Step => ({ kind: 'board', action });

/** "Nicht gemacht": counts as sips and for the shirker of the evening. */
export const refuse = (turn: Turn, sips = turn.penalty): Outcome =>
  outcome('Nicht gemacht', { kind: 'drink', players: [turn.name], drink: { sips }, fine: true });

const orDrink = (turn: Turn, what: Drink): Outcome =>
  outcome('Lieber trinken', { kind: 'drink', players: [turn.name], drink: what, fine: true });

// ---------------------------------------------------------------- fields ---

export const mustDrink =
  (what: Drink, ...then: Step[]): TurnPlay =>
  (turn) => [outcome('Prost!', drink(turn.name, what), ...then), refuse(turn)];

export const drinkWithSomebody =
  (what: Drink): TurnPlay =>
  (turn) => [
    {
      ...outcome(
        'Aussuchen',
        pickOne(`Wer trinkt mit ${turn.name}?`, others(turn), (player) => [drink([turn.name, player], what)], {
          hint: drinks(what),
        }),
      ),
      note: `beide ${drinkAll(what)}`,
    },
    refuse(turn),
  ];

export const moves =
  (label: string, action: BoardAction, note?: string): TurnPlay =>
  () => [{ ...outcome(label, board(action)), note }];

/** Hits the leaders or tail-enders; asks only if several are level. */
export const placeDrinks = (turn: Turn, names: string[], what: Drink): Outcome[] => [
  outcome(
    'Prost!',
    ...(names.length === 1
      ? [drink(names, what)]
      : [pickOne('Gleichstand: Wer ist Letzter?', names, (player) => [drink(player, what)], { hint: drinks(what) })]),
  ),
];

// ----------------------------------------------------------------- cards ---

/** "(Oder trinke ...)" */
export const taskOrDrink =
  (what: Drink, seconds?: number): TurnPlay =>
  (turn) =>
    seconds
      ? [
          { ...outcome('Timer starten', timer(seconds, [], [drink(turn.name, what)])), note: `${seconds} Sekunden` },
          orDrink(turn, what),
        ]
      : [nothing('Gemacht'), orDrink(turn, what)];

/** Trying is not optional, failing costs. */
export const manageOrDrink =
  (made: string, failed: string, what: Drink, seconds?: number): TurnPlay =>
  (turn) =>
    seconds
      ? [
          {
            ...outcome('Timer starten', timer(seconds, [], [drink(turn.name, what)])),
            note: `${seconds} Sekunden`,
          },
          refuse(turn),
        ]
      : [nothing(made), outcome(failed, drink(turn.name, what))];

const timer = (seconds: number, made: Step[], failed: Step[]): Step => ({ kind: 'timer', seconds, made, failed });

export const loserDrinks =
  (ask: string, what: Drink, from: (turn: Turn) => string[] = (turn) => turn.players): TurnPlay =>
  (turn) => [
    outcome('Prost!', pickOne(ask, from(turn), (player) => [drink(player, what)], { hint: drinks(what) })),
  ];

export const perMistake =
  (ask: string, max: number): TurnPlay =>
  (turn) => [
    nothing('Alles geschafft'),
    {
      ...outcome('Nicht ganz', {
        kind: 'number',
        ask,
        min: 1,
        max,
        then: (count) => [drink(turn.name, count)],
      }),
      note: 'je einen Schluck',
    },
  ];

/** The card stays on the table for `rounds` rounds, or until it is taken away. */
export const lasting =
  (rounds: number | undefined, draft: (turn: Turn) => Omit<EffectDraft, 'lasts'>): TurnPlay =>
  (turn) => [
    {
      ...outcome('Mach ich', effect({ ...draft(turn), lasts: rounds && rounds * turn.players.length })),
      note: rounds ? (rounds === 1 ? 'bis zum nächsten Zug' : `${rounds} Runden lang`) : 'bis auf Weiteres',
    },
    refuse(turn),
  ];

export { drink, drinkAll, drinks, effect, give, outcome, pickMany, pickOne };
