import type { ImageSourcePropType } from 'react-native';
import type { Card, CardCategory } from '../game/types';
import type { BoardField, CardCategory as BoardCardCategory } from '../drinkopoly/types';
import type { Outcome, Step } from '../play/types';
import { fieldIcons, scenes, type titles } from './art';
import { colors } from './theme';

type Scene = keyof typeof scenes;

export type CardLook = {
  picture: { source: ImageSourcePropType; width: number; height: number; floats?: boolean };
  title: keyof typeof titles;
  /** Colour of the card, of its text and of names and amounts. */
  color: string;
  text: string;
  accent: string;
};

const pictureOf = (scene: Scene): CardLook['picture'] => ({ source: scenes[scene], width: 1000, height: 700 });

const look = (
  title: CardLook['title'],
  scene: Scene,
  color: string,
  text = colors.cream,
  accent = colors.amberLight,
): CardLook => ({ title, picture: pictureOf(scene), color, text, accent });

const LOOKS: Record<CardCategory, CardLook> = {
  themenspiel: look('themenspiel', 'themenspiel', '#2B62E3'),
  'live-event': look('live-event', 'live', '#C2185B'),
  challenge: look('challenge', 'challenge', '#D8451F'),
  zeitaufgabe: look('zeitaufgabe', 'zeit', '#0B7F7A'),
  pflicht: look('pflicht', 'pflicht', '#A81E2D'),
  wahrheit: look('wahrheit', 'wahrheit', '#4C36B5'),
  team: look('team', 'team', '#A92C9B'),
  event: look('event', 'event', '#6B2BD1'),
  'event-einmalig': look('event', 'event', '#6B2BD1'),
  vote: look('vote', 'vote', '#1766B8'),
  einzel: look('einzel', 'einzel', colors.amber, colors.ink, colors.darkRed),
  alle: look('alle', 'alle', '#1F7A3D'),
  quiz: look('quiz', 'quiz', '#0A86A8'),
  virus: look('virus', 'virus', '#2E3D12'),
};

const ENDING = look('ending', 'geheilt', '#E9DDC6', colors.ink, colors.darkRed);

/** The two big categories come with two drawings each, so they do not wear out. */
const SECOND_SCENE: Partial<Record<CardCategory, Scene>> = { einzel: 'einzel2', alle: 'alle2' };

export function cardLook(card: Card, outcomes: Outcome[]): CardLook {
  if (card.render === 'ending') return ENDING;
  const base = LOOKS[card.category];
  const second = SECOND_SCENE[card.category];
  if (!second) return base;
  const special = strongDrink(outcomes);
  if (special) return { ...base, picture: pictureOf(special) };
  const number = [...card.id].reduce((sum, letter) => sum + letter.charCodeAt(0), 0);
  return number % 2 ? { ...base, picture: pictureOf(second) } : base;
}

const BOARD_LOOKS: Record<BoardCardCategory, CardLook> = {
  interaktion: look('interaktion', 'interaktion', '#D81B73'),
  aktiv: look('aktiv', 'aktiv', '#2E8B2E'),
  denksport: look('denksport', 'quiz', '#1766B8'),
  trink: look('trink', 'ex', '#E8590C'),
};

export function boardCardLook(category: BoardCardCategory, outcomes: Outcome[]): CardLook {
  const base = BOARD_LOOKS[category];
  return category === 'trink' && strongDrink(outcomes) === 'shot' ? { ...base, picture: pictureOf('shot') } : base;
}

/** Colours of the fields, on the board and on the card that opens there. */
export function fieldColor({ corner, type, icon }: BoardField): string {
  if (corner || type === 'start') return '#E0357A';
  if (icon === 'ex') return '#D8262F';
  if (icon === 'none') return '#3E9E2B';
  if (icon === 'shot' || icon === 'cheers') return '#E8640C';
  if (type === 'drink') return '#F29A0E';
  if (type === 'card') return '#2A6BE8';
  if (type === 'move' || type === 'swap') return '#0E9CA6';
  return '#8436E0';
}

export const boardFieldLook = (field: BoardField): CardLook => ({
  title: field.corner ?? (field.type === 'start' ? 'start' : 'drinkopoly'),
  picture: { source: fieldIcons[field.icon], width: 200, height: 200, floats: true },
  color: fieldColor(field),
  text: colors.foam,
  accent: '#FFE48A',
});

/** Does the card come down to emptying a glass or a shot? Then the drawing shows it. */
function strongDrink(outcomes: Outcome[]): 'ex' | 'shot' | null {
  const drinks = outcomes.flatMap((o) => o.steps).filter((s): s is Extract<Step, { kind: 'drink' }> => s.kind === 'drink');
  if (drinks.some((s) => s.drink.ex)) return 'ex';
  if (drinks.some((s) => s.drink.shots)) return 'shot';
  return null;
}
