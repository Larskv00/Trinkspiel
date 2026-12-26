import {
  EX,
  SHOT,
  board,
  drink,
  drinkAll,
  drinkWithSomebody,
  drinks,
  moves,
  mustDrink,
  nothing,
  others,
  outcome,
  pickMany,
  pickOne,
  placeDrinks,
  refuse,
} from './plays';
import type { BoardField } from './types';

/**
 * The 42 board fields, index 0-41, laid out counter-clockwise from START.
 * `title` is both the board label and the text on the card, `play` says what
 * happens there. Fields without `play` draw a card.
 */
export const fields: BoardField[] = [
  {
    index: 0,
    title: 'START / ZIEL',
    type: 'start',
    icon: 'start',
    play: () => [nothing()],
  },
  {
    index: 1,
    title: 'Trinke einen Schluck',
    type: 'drink',
    icon: 'beer',
    play: mustDrink({ sips: 1 }),
  },
  {
    index: 2,
    title: 'Trinke einen Kurzen',
    type: 'drink',
    icon: 'shot',
    play: mustDrink(SHOT),
  },
  { index: 3, title: 'KARTE', type: 'card', icon: 'card' },
  {
    index: 4,
    title: 'Keiner trinkt',
    type: 'neutral',
    icon: 'none',
    play: () => [nothing()],
  },
  {
    index: 5,
    title: 'Trinke einen Schluck und würfle noch einmal',
    type: 'drink',
    icon: 'dice',
    play: mustDrink({ sips: 1 }, board({ kind: 'roll-again' })),
  },
  {
    index: 6,
    title: 'Gehe 3 Felder zurück',
    type: 'move',
    icon: 'back',
    play: moves('Weiter', { kind: 'move', by: -3 }),
  },
  {
    index: 7,
    title: 'Wähle, wer mit dir einen Kurzen trinkt',
    type: 'choose_player',
    icon: 'cheers',
    play: drinkWithSomebody(SHOT),
  },
  { index: 8, title: 'KARTE', type: 'card', icon: 'card' },
  {
    index: 9,
    title: 'Zurück auf Start',
    type: 'move',
    icon: 'restart',
    play: moves('Weiter', { kind: 'go', to: 0 }),
  },
  {
    index: 10,
    title: 'Trinke mit beiden Nachbarn 3 Schlücke',
    type: 'group',
    icon: 'mugs',
    play: (turn) => [outcome('Prost!', drink([turn.name, turn.left, turn.right], { sips: 3 })), refuse(turn)],
  },
  {
    index: 11,
    title: 'THEKE',
    rule: 'Alle trinken',
    type: 'special',
    corner: 'theke',
    icon: 'bar',
    play: (turn) => [outcome('Prost!', drink(turn.players, { sips: 1 }))],
  },
  {
    index: 12,
    title: 'Trinke einen Schluck',
    type: 'drink',
    icon: 'beer',
    play: mustDrink({ sips: 1 }),
  },
  {
    index: 13,
    title: 'Tausche deine Figur mit dem rechten Nachbarn',
    type: 'swap',
    icon: 'swap',
    play: (turn) => [outcome('Tauschen', board({ kind: 'swap', other: turn.right }))],
  },
  { index: 14, title: 'KARTE', type: 'card', icon: 'card' },
  {
    index: 15,
    title: 'Trinke einen Kurzen',
    type: 'drink',
    icon: 'shot',
    play: mustDrink(SHOT),
  },
  {
    index: 16,
    title: 'Der Jüngste trinkt einen Schluck',
    type: 'group',
    icon: 'youngest',
    play: (turn) => [
      outcome(
        'Prost!',
        ...(turn.youngest
          ? [drink(turn.youngest, { sips: 1 })]
          : [
              pickOne(
                'Wer ist am jüngsten?',
                turn.players,
                (player) => [drink(player, { sips: 1 }), board({ kind: 'youngest', player })],
                { hint: drinks({ sips: 1 }) },
              ),
            ]),
      ),
    ],
  },
  {
    index: 17,
    title: 'Beide Nachbarn trinken einen Kurzen',
    type: 'group',
    icon: 'shot',
    play: (turn) => [outcome('Prost!', drink([turn.left, turn.right], SHOT))],
  },
  { index: 18, title: 'KARTE', type: 'card', icon: 'card' },
  {
    index: 19,
    title: 'Alle außer dir trinken',
    type: 'group',
    icon: 'group',
    play: (turn) => [outcome('Prost!', drink(others(turn), { sips: 1 }))],
  },
  {
    index: 20,
    title: 'Der Letzte trinkt 2 Schlücke',
    type: 'group',
    icon: 'last',
    play: (turn) => placeDrinks(turn, turn.last, { sips: 2 }),
  },
  {
    index: 21,
    title: 'STRIPTEASE BAR',
    rule: '2 Kurze oder ausziehen',
    type: 'special',
    corner: 'striptease',
    icon: 'dancer',
    play: (turn) => [
      outcome('Trinken', drink(turn.name, { shots: 2 })),
      outcome('Ausziehen', drink(others(turn), { shots: 2 })),
    ],
  },
  {
    index: 22,
    title: 'Trinke einen Schluck',
    type: 'drink',
    icon: 'beer',
    play: mustDrink({ sips: 1 }),
  },
  {
    index: 23,
    title: 'Trinke einen Kurzen und gehe 2 Felder zurück',
    type: 'drink',
    icon: 'back',
    play: mustDrink(SHOT, board({ kind: 'move', by: -2 })),
  },
  { index: 24, title: 'KARTE', type: 'card', icon: 'card' },
  {
    index: 25,
    title: 'Mit 1, 3 oder 5 darfst du weiter',
    type: 'dice_check',
    icon: 'dice',
    play: (turn) => [
      {
        ...outcome('Würfeln', {
          kind: 'dice',
          ask: 'Mit 1, 3 oder 5 darfst du weiter',
          then: (value) => (value % 2 === 1 ? [] : refuse(turn).steps),
        }),
        note: `sonst ${turn.penalty} Schlücke`,
      },
    ],
  },
  {
    index: 26,
    title: 'Du musst austrinken',
    type: 'drink',
    icon: 'ex',
    play: mustDrink(EX),
  },
  {
    index: 27,
    title: 'Wähle, wer mit dir 2 Schlücke trinkt',
    type: 'choose_player',
    icon: 'cheers',
    play: drinkWithSomebody({ sips: 2 }),
  },
  {
    index: 28,
    title: 'Gehe 3 Felder zurück',
    type: 'move',
    icon: 'back',
    play: moves('Weiter', { kind: 'move', by: -3 }),
  },
  { index: 29, title: 'KARTE', type: 'card', icon: 'card' },
  {
    index: 30,
    title: 'Der Letzte trinkt 2 Schlücke',
    type: 'group',
    icon: 'last',
    play: (turn) => placeDrinks(turn, turn.last, { sips: 2 }),
  },
  {
    index: 31,
    title: 'AUSNÜCHTERUNG',
    rule: '1 Runde aussetzen',
    type: 'special',
    corner: 'ausnuechterung',
    icon: 'sleep',
    play: moves('Verstanden', { kind: 'sit-out' }),
  },
  {
    index: 32,
    title: 'Gehe zurück in die Striptease Bar',
    type: 'move',
    icon: 'dancer',
    play: moves('Weiter', { kind: 'go', to: 21 }, 'zurück in die Bar'),
  },
  {
    index: 33,
    title: 'Alle in Jeans trinken',
    type: 'group',
    icon: 'jeans',
    play: (turn) => [
      outcome(
        'Prost!',
        pickMany('Wer trägt Jeans?', turn.players, (picked) => [drink(picked, { sips: 1 })], {
          hint: drinkAll({ sips: 1 }),
          none: 'Niemand',
        }),
      ),
    ],
  },
  {
    index: 34,
    title: 'Alle außer dir trinken einen Kurzen',
    type: 'group',
    icon: 'shot',
    play: (turn) => [outcome('Prost!', drink(others(turn), SHOT))],
  },
  { index: 35, title: 'KARTE', type: 'card', icon: 'card' },
  {
    index: 36,
    title: 'Jeder würfelt, wer mit der höchsten Zahl trinkt zwei Kurze',
    type: 'group',
    icon: 'dice',
    play: (turn) => [
      {
        ...outcome('Alle würfeln', {
          kind: 'roll-off',
          ask: 'Die höchste Zahl trinkt zwei Kurze',
          players: turn.players,
          then: (highest) => [drink(highest, { shots: 2 })],
        }),
        note: 'die App würfelt für jeden',
      },
    ],
  },
  { index: 37, title: 'KARTE', type: 'card', icon: 'card' },
  {
    index: 38,
    title: 'Der Erste und der Letzte stoßen an',
    type: 'group',
    icon: 'cheers',
    play: (turn) => [
      outcome(
        'Prost!',
        ...(turn.first.length === 1 && turn.last.length === 1
          ? [drink([...turn.first, ...turn.last], { sips: 1 })]
          : [
              pickOne('Gleichstand: Wer ist Erster?', turn.first, (first) => [
                pickOne('Gleichstand: Wer ist Letzter?', turn.last, (last) => [drink([first, last], { sips: 1 })]),
              ]),
            ]),
      ),
    ],
  },
  {
    index: 39,
    title: 'Tausche deine Spielfigur mit dem Letzten',
    type: 'swap',
    icon: 'swap',
    play: (turn) => {
      if (turn.last.includes(turn.name)) return [nothing('Du bist selbst Letzter')];
      return [
        outcome(
          'Tauschen',
          pickOne('Mit wem tauschst du?', turn.last, (other) => [board({ kind: 'swap', other })]),
        ),
      ];
    },
  },
  {
    index: 40,
    title: 'Gehe 5 Felder zurück',
    type: 'move',
    icon: 'back',
    play: moves('Weiter', { kind: 'move', by: -5 }),
  },
  {
    index: 41,
    title: 'Steh auf und trinke dein Getränk aus',
    type: 'drink',
    icon: 'ex',
    play: mustDrink(EX),
  },
];

export const BOARD_SIZE = fields.length;
