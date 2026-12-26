import { plainText, toSegments, type Segment } from '../play/segments';
import { drink, drinkAll, outcome, pickMany, sipsText } from '../play/steps';
import type { Outcome } from '../play/types';
import { allCards } from './content';
import type { PlayContext } from './plays';
import type { Card, ChallengeFamily, SipRange } from './types';

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function rollSips(range: SipRange | undefined): number {
  if (!range) return 0;
  const [min, max] = range;
  if (min >= max) return min;
  return min + Math.floor(Math.random() * (max - min + 1));
}

export function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

/** Picks `count` names, preferring distinct players; if the group is smaller
 * than `count`, later slots reuse already-picked names rather than crashing. */
function pickDistinctNames(players: string[], count: number): string[] {
  const pool = shuffle(players);
  const picked: string[] = [];
  for (let i = 0; i < count; i++) {
    picked.push(pool[i % pool.length]);
  }
  return picked;
}

const CHALLENGE_LETTERS = 'ABCDEFGHIKLMNOPRSTW';
const CHALLENGE_COLORS = ['Rot', 'Blau', 'Grün', 'Gelb', 'Schwarz', 'Weiß', 'Orange', 'Lila', 'Rosa', 'Braun'];
const CHALLENGE_SPORTS = [
  'Fußball',
  'Basketball',
  'Tennis',
  'Schwimmen',
  'Leichtathletik',
  'Boxen',
  'Formel 1',
  'Golf',
];
const CHALLENGE_LANDMARKS = [
  'Eiffelturm',
  'Freiheitsstatue',
  'Kolosseum',
  'Chinesische Mauer',
  'Big Ben',
  'Taj Mahal',
  'Brandenburger Tor',
  'Sagrada Família',
  'Pyramiden von Gizeh',
  'Sydney Opera House',
];
const CHALLENGE_WORDS = ['love', 'night', 'money', 'dance', 'fire', 'dream', 'crazy', 'run', 'baby', 'time'];

export function pickChallengeClue(family: ChallengeFamily = 'letter'): { label: string; value: string } {
  if (family === 'color') {
    return { label: 'Farbe', value: pickRandom(CHALLENGE_COLORS) };
  }
  if (family === 'sport') {
    return { label: 'Sportart', value: pickRandom(CHALLENGE_SPORTS) };
  }
  if (family === 'landmark') {
    return { label: 'Sehenswürdigkeit', value: pickRandom(CHALLENGE_LANDMARKS) };
  }
  if (family === 'word') {
    return { label: 'Englisches Wort', value: pickRandom(CHALLENGE_WORDS) };
  }
  if (family === 'letterStart') {
    return { label: 'Anfangsbuchstabe', value: pickRandom(CHALLENGE_LETTERS.split('')) };
  }
  const mode = pickRandom(['start', 'length'] as const);
  if (mode === 'start') {
    return { label: 'Anfangsbuchstabe', value: pickRandom(CHALLENGE_LETTERS.split('')) };
  }
  const length = 5 + Math.floor(Math.random() * 4);
  return { label: 'Buchstabenanzahl', value: String(length) };
}

/** A drawn card: names, amounts and buttons are settled. */
export type DrawnCard = {
  card: Card;
  text: Segment[];
  /** Quiz answer or second half of a virus card. */
  solution: Segment[];
  challengeClue?: { label: string; value: string };
  outcomes: Outcome[];
  skip: Outcome | null;
  names: Names;
  sips: number;
};

type Names = Pick<PlayContext, 'name' | 'name2' | 'name3' | 'name4'>;

export function drawCard(card: Card, players: string[], multiplier: number): DrawnCard {
  const sips = (card.sipRange ? rollSips(card.sipRange) : 2) * (card.multiply === false ? 1 : multiplier);
  const [name, name2, name3, name4] = pickDistinctNames(players, 4);
  const clue = card.render === 'challenge' ? pickChallengeClue(card.challengeFamily) : undefined;
  return fillCard(card, { name, name2, name3, name4 }, sips, players, clue);
}

export function fillCard(
  card: Card,
  names: Names,
  sips: number,
  players: string[],
  challengeClue?: DrawnCard['challengeClue'],
): DrawnCard {
  const values = { ...names, sips, schlucke: sips === 1 ? 'Schluck' : 'Schlücke' };
  const text = toSegments(card.text, values);
  const solution = toSegments(card.dissolutionText ?? card.quizAnswer ?? '', values);
  const context: PlayContext = {
    ...names,
    sips,
    players,
    now: new Date(),
    text: plainText(text),
    ending: plainText(solution),
  };
  return {
    card,
    text,
    solution,
    challengeClue,
    outcomes: card.play(context),
    skip: card.noSkip ? null : skipOutcome(card, context),
    names,
    sips,
  };
}

/** Skipping costs five times the sips, for whoever the card is about. */
function skipOutcome(card: Card, context: PlayContext): Outcome {
  const sips = context.sips * 5;
  const personal = !card.forAll && /^\{name\}/.test(card.text);
  const payers = [...new Set(card.skip?.(context) ?? (personal ? [context.name] : context.players))];
  if (payers.length === 1) return outcome('Überspringen', drink(payers[0], sips));
  return {
    ...outcome(
      'Überspringen',
      pickMany('Wer überspringt?', payers, (picked) => [drink(picked, sips)], {
        hint: drinkAll({ sips }),
        none: 'Niemand trinkt',
      }),
    ),
    note: `kostet ${sipsText(sips)}`,
  };
}

/** Somebody takes over the card: they swap places with the named player. */
export function stealCard(drawn: DrawnCard, thief: string, players: string[]): DrawnCard {
  const { name, name2, name3, name4 } = drawn.names;
  const swap = (player: string) => (player === thief ? name : player);
  const names = { name: thief, name2: swap(name2), name3: swap(name3), name4: swap(name4) };
  return fillCard(drawn.card, names, drawn.sips, players, drawn.challengeClue);
}

export const canBeStolen = (drawn: DrawnCard, thief: string) =>
  /^\{name\}/.test(drawn.card.text) && drawn.names.name !== thief;

/** Builds one shuffled session deck: expands weighted cards, and randomly
 * assigns 10 of the 20 Live-Events to "trinkt", the other 10 to "verteilt". */
export function buildDeck(): Card[] {
  const expanded: Card[] = [];
  for (const card of allCards) {
    const copies = card.weight ?? 1;
    for (let i = 0; i < copies; i++) {
      expanded.push(card);
    }
  }

  const liveEventIds = shuffle(allCards.filter((c) => c.category === 'live-event').map((c) => c.id));
  const drinkingIds = new Set(liveEventIds.slice(0, 10));

  const withLiveEventVerb = expanded.map((card) => {
    if (card.category !== 'live-event') return card;
    const verb = drinkingIds.has(card.id) ? 'trinkt' : 'verteilt';
    return { ...card, text: card.text.replace('{verb}', verb) };
  });

  // Only on the test branch: the cards with the most text, always in the same order.
  const first = ['themenspiel-34', 'einzel-38', 'vote-17', 'vote-1', 'vote-0', 'vote-7'];
  void shuffle;
  return first.map((id) => withLiveEventVerb.find((card) => card.id === id)!);
}
