import type { Play, PlayContext } from './plays';

export type SipRange = [number, number];

export type RenderKind =
  | 'text'
  | 'challenge'
  | 'vote'
  | 'quiz'
  | 'twist'
  | 'ending';

export type ChallengeFamily = 'letter' | 'letterStart' | 'color' | 'sport' | 'landmark' | 'word';

export type CardCategory =
  | 'themenspiel'
  | 'live-event'
  | 'challenge'
  | 'zeitaufgabe'
  | 'pflicht'
  | 'wahrheit'
  | 'team'
  | 'event'
  | 'event-einmalig'
  | 'vote'
  | 'einzel'
  | 'alle'
  | 'quiz'
  | 'virus';

export type Card = {
  id: string;
  category: CardCategory;
  render: RenderKind;
  /** Text with {name}/{name2}/{name3}/{name4} placeholders, resolved once the card is drawn. */
  text: string;
  /** Base sip range before the game-mode multiplier is applied. */
  sipRange?: SipRange;
  /** Some "Events Einmalig" cards are excluded from the mode multiplier. */
  multiply?: boolean;
  /** The buttons of the card and who drinks what when they are tapped. */
  play: Play;
  /** How many copies of this card go into the shuffled deck. */
  weight?: number;
  /** Who pays when the card is skipped. Default: the named player, or whoever refuses on group cards. */
  skip?: (card: PlayContext) => string[];
  noSkip?: boolean;
  /** Challenge only: sips the loser(s) drink; winner distributes double that amount. */
  challengeCategory?: string;
  /** Challenge only: which clue pool to draw from (default 'letter'). */
  challengeFamily?: ChallengeFamily;
  /** Vote only. */
  optionA?: string;
  optionB?: string;
  /** Card applies to the whole group, shown as a "Für alle" badge. */
  forAll?: boolean;
  /** Quiz only: "Errate den Film"/"Errate die Serie", shown above the emoji clue. */
  quizPrompt?: string;
  /** Quiz only: the solution text revealed on tap. */
  quizAnswer?: string;
  /** Second half of a virus card: ends the rule or solves the twist. */
  dissolutionText?: string;
};
