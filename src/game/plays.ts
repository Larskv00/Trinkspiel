import { drink, drinkAll, drinks, effect, give, outcome, pickMany, pickOne } from '../play/steps';
import type { Drink, EffectDraft, Outcome, Step } from '../play/types';

/** Everything a card knows once it is drawn. */
export type PlayContext = {
  name: string;
  name2: string;
  name3: string;
  name4: string;
  /** Sips printed on the card, with the multiplier of the game mode. */
  sips: number;
  players: string[];
  now: Date;
  text: string;
  /** Text that ends a rule or solves a twist, with the names filled in. */
  ending: string;
};

/**
 * The buttons of a card. Whatever the text already settles is counted by one
 * tap; a question only comes up when the text leaves something open.
 */
export type Play = (card: PlayContext) => Outcome[];

export const EX: Drink = { ex: 1 };
export const SHOT: Drink = { shots: 1 };

const amountOf = (card: PlayContext, what?: Drink): Drink => what ?? { sips: card.sips };

export const nothing = (label = 'Weiter', note?: string): Outcome => ({ label, note, steps: [] });

export const others = (card: PlayContext) => card.players.filter((p) => p !== card.name);

/** "3 Runden" means everybody had their turn three times. */
export const rounds = (card: PlayContext, count: number) => count * card.players.length;

// ------------------------------------------------- the named player ---------

export const nameDrinks =
  (what?: Drink): Play =>
  (card) => [outcome('Prost!', drink(card.name, amountOf(card, what)))];

export const nameGives =
  (options?: { minPlayers?: number; maxPlayers?: number }): Play =>
  (card) => [outcome('Verteilen', give(card.name, card.sips, card.players, options))];

export const ifTrueDrinks =
  (what?: Drink): Play =>
  (card) => [outcome('Ja', drink(card.name, amountOf(card, what))), nothing('Nein')];

export const ifTrueGives: Play = (card) => [
  outcome('Ja', give(card.name, card.sips, card.players)),
  nothing('Nein'),
];

export const ifTrueGivesElseDrinks: Play = (card) => [
  outcome('Ja', give(card.name, card.sips, card.players)),
  outcome('Nein', drink(card.name, card.sips)),
];

export const ifTrueDrinksElseGives: Play = (card) => [
  outcome('Ja', drink(card.name, card.sips)),
  outcome('Nein', give(card.name, card.sips, card.players)),
];

export const doItOrDrink =
  (what?: Drink, done = 'Gemacht'): Play =>
  (card) => [nothing(done), outcome('Lieber trinken', drink(card.name, amountOf(card, what)))];

// ----------------------------------------------------- the whole table ------

export const allDrink =
  (what?: Drink): Play =>
  (card) => [outcome('Prost!', drink(card.players, amountOf(card, what)))];

/** Everybody the text applies to drinks. */
export const whoeverDrinks =
  (ask = 'Auf wen trifft das zu?', what?: Drink, none = 'Niemand'): Play =>
  (card) => [
    outcome(
      'Prost!',
      pickMany(ask, card.players, (picked) => [drink(picked, amountOf(card, what))], {
        hint: drinkAll(amountOf(card, what)),
        none,
      }),
    ),
  ];

export const theOneDrinks =
  (ask: string, what?: Drink): Play =>
  (card) => [
    outcome(
      'Prost!',
      pickOne(ask, card.players, (player) => [drink(player, amountOf(card, what))], {
        hint: drinks(amountOf(card, what)),
      }),
    ),
  ];

/** Everybody the text applies to hands out `sips` - all of it is given out in one go. */
export const whoeverGives =
  (ask = 'Auf wen trifft das zu?'): Play =>
  (card) => [outcome('Verteilen', givers(card, ask, card.sips))];

export function givers(card: PlayContext, ask: string, sips: number): Step {
  return pickMany(
    ask,
    card.players,
    (picked) => [
      give(picked.length === 1 ? picked[0] : undefined, picked.length * sips, card.players, {
        ask: picked.length > 1 ? `Zusammen ${picked.length * sips} Schlücke: Wer bekommt sie?` : undefined,
      }),
    ],
    { hint: `verteilen je ${sips} ${sips === 1 ? 'Schluck' : 'Schlücke'}`, none: 'Niemand' },
  );
}

/** Somebody the players know hands out sips; only the receivers matter. */
export const somebodyGives: Play = (card) => [outcome('Verteilen', give(undefined, card.sips, card.players))];

// ------------------------------------------------------------- two names ----

export const loserOfTwoDrinks =
  (ask = 'Wer hat verloren?', what?: Drink): Play =>
  (card) => [
    outcome(
      'Prost!',
      pickOne(ask, [card.name, card.name2], (player) => [drink(player, amountOf(card, what))], {
        hint: drinks(amountOf(card, what)),
      }),
    ),
  ];

/** "Der von beiden, der ..., verteilt" */
export const oneOfTwoGives =
  (ask: string): Play =>
  (card) => [
    outcome('Verteilen', pickOne(ask, [card.name, card.name2], (player) => [give(player, card.sips, card.players)])),
  ];

/** {name} judges {name2} and {name3}. */
export const chosenOneGives =
  (ask: string): Play =>
  (card) => [
    outcome('Verteilen', pickOne(ask, [card.name2, card.name3], (player) => [give(player, card.sips, card.players)])),
  ];

export const chosenOneDrinks =
  (ask: string): Play =>
  (card) => [
    outcome(
      'Prost!',
      pickOne(ask, [card.name2, card.name3], (player) => [drink(player, card.sips)], {
        hint: drinks({ sips: card.sips }),
      }),
    ),
  ];

/** "{name} verteilt an {name2}, wenn er ... ist als du. Wenn nicht, trinke sie selbst." */
export const comparesWithName2 =
  (yes: string, no: string): Play =>
  (card) => [
    outcome(`${card.name2} ist ${yes}`, drink(card.name2, card.sips)),
    outcome(no, drink(card.name, card.sips)),
  ];

// ------------------------------------------------------------- time limit ---

/** {name} has to manage it in time or drinks. */
export const beatTheClock =
  (seconds: number, made: Drink = {}): Play =>
  (card) => [timed(seconds, card.name, card.sips, made)];

const timed = (seconds: number, player: string, sips: number, made: Drink): Outcome =>
  outcome('Los', {
    kind: 'timer',
    seconds,
    made: made.ex || made.shots || made.sips ? [drink(player, made)] : [],
    failed: [drink(player, sips)],
  });

/** {name} first picks who has to manage it. */
export const chosenOneBeatsTheClock =
  (seconds: number, made: Drink = {}): Play =>
  (card) => [
    outcome(
      'Los',
      pickOne(`Wen wählt ${card.name}?`, others(card), (player) => timed(seconds, player, card.sips, made).steps),
    ),
  ];

// ----------------------------------------------------------------- rules ----

/** The card stays active: `lasts` counts cards, without it the rule stays until the end. */
export const rule =
  (draft: (card: PlayContext) => Omit<EffectDraft, 'text'>): Play =>
  (card) => {
    const effectDraft: EffectDraft = { text: card.text, ...draft(card) };
    return [{ ...outcome('Regel gilt', effect(effectDraft)), note: durationText(effectDraft) }];
  };

export function durationText({ lasts, minutes }: Pick<EffectDraft, 'lasts' | 'minutes'>): string {
  if (minutes) return `${minutes} Minuten lang`;
  if (lasts) return `für die nächsten ${lasts} Karten`;
  return 'bis zum Ende des Spiels';
}

export const doubles = (card: PlayContext, player: string, lasts?: number): Step =>
  effect({
    title: `${player} trinkt doppelt`,
    text: `${player} trinkt alle Schlücke doppelt.`,
    lasts,
    modifier: { kind: 'double', player },
  });
