import type { TurnPlay } from './plays';

export type FieldType =
  | 'start'
  | 'drink'
  | 'card'
  | 'neutral'
  | 'move'
  | 'choose_player'
  | 'group'
  | 'special'
  | 'swap'
  | 'dice_check';

export type FieldIcon =
  | 'start'
  | 'beer'
  | 'shot'
  | 'card'
  | 'none'
  | 'dice'
  | 'back'
  | 'restart'
  | 'cheers'
  | 'mugs'
  | 'ex'
  | 'swap'
  | 'youngest'
  | 'group'
  | 'last'
  | 'jeans'
  | 'bar'
  | 'dancer'
  | 'sleep';

export type BoardField = {
  index: number;
  title: string;
  /** What happens on a corner, whose title does not say it. */
  rule?: string;
  type: FieldType;
  corner?: 'theke' | 'striptease' | 'ausnuechterung';
  icon: FieldIcon;
  /** The buttons and who drinks what. Missing on fields that draw a card. */
  play?: TurnPlay;
};

export type CardCategory = 'interaktion' | 'aktiv' | 'denksport' | 'trink';

export type DrinkopolyCard = {
  id: number;
  category: CardCategory;
  text: string;
  play: TurnPlay;
};

export type Pawn = {
  name: string;
  position: number;
  /** Steps walked in total - decides who is first and last across laps. */
  distance: number;
  sittingOut: boolean;
  jokers: number;
  /** Sips, shots and glasses drunk instead of doing the task, in sips. */
  fines: number;
};
