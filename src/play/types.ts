/** What somebody drinks. Sips, shots and emptied glasses are never mixed up. */
export type Drink = { sips?: number; shots?: number; ex?: number };

/** One player's running total. */
export type Tally = { sips: number; shots: number; ex: number };

export type Entry = {
  player: string;
  drink: Drink;
  /** Drunk instead of doing the task (Drinkopoly keeps a separate score for that). */
  fine?: boolean;
};

/** An entry after all active effects were applied - this is what really gets counted. */
export type Counted = { player: string; drink: Tally; notes: string[] };

/**
 * One thing that happens after a button was tapped. Everything the card text
 * already settles is a `drink`; the other kinds ask for exactly the one piece
 * of information the text leaves open.
 */
export type Step =
  | { kind: 'drink'; players: string[]; drink: Drink; fine?: boolean }
  /** Tap who it hits. `count: 1` answers on the first tap, 'any' needs a confirm. */
  | {
      kind: 'pick';
      ask: string;
      /** Second line: what happens to the picked ones, e.g. "trinkt 3 Schlücke". */
      hint?: string;
      from: string[];
      count: number | 'any';
      /** Offers "nobody" under this label. */
      none?: string;
      then: (picked: string[]) => Step[];
    }
  /** Hand out a fixed number of sips: only the receivers have to be tapped. */
  | {
      kind: 'give';
      by?: string;
      ask?: string;
      to: string[];
      sips: number;
      minPlayers?: number;
      maxPlayers?: number;
      none?: string;
    }
  | {
      kind: 'number';
      ask: string;
      min: number;
      max: number;
      start?: number;
      then: (value: number) => Step[];
    }
  /** Every player names their own number and drinks it. */
  | { kind: 'each'; ask: string; players: string[]; min: number; max: number }
  /** For tasks that go around the table: one tap per portion, as it happens. */
  | {
      kind: 'count';
      ask: string;
      players: string[];
      sips: number;
      /** Ends by itself after this many taps. */
      taps?: number;
      /** This player drinks every handed-out sip as well. */
      withPlayer?: string;
    }
  | { kind: 'slot'; min: number; max: number; then: (value: number) => Step[] }
  | { kind: 'coin'; heads: Step[]; tails: Step[] }
  | { kind: 'timer'; seconds: number; made: Step[]; failed: Step[] }
  /** One roll of the die decides. */
  | { kind: 'dice'; ask: string; then: (value: number) => Step[] }
  /** Everybody rolls, the highest number is hit. */
  | { kind: 'roll-off'; ask: string; players: string[]; then: (highest: string) => Step[] }
  /** Depends on the time at the moment of the tap. */
  | { kind: 'clock'; then: (now: Date) => Step[] }
  /** Uncovers the second half of the card (quiz answer, twist). */
  | { kind: 'reveal'; button?: string }
  | { kind: 'confirm'; ask?: string; label: string }
  | { kind: 'effect'; effect: EffectDraft }
  | { kind: 'board'; action: BoardAction }
  /** Changes what was collected so far (used by rules like the magic mirror). */
  | { kind: 'rewrite'; rewrite: (entries: Entry[]) => Entry[] };

/** Drinkopoly only: what happens to the pawns. */
export type BoardAction =
  | { kind: 'move'; by: number }
  | { kind: 'go'; to: number }
  | { kind: 'swap'; other: string }
  | { kind: 'sit-out' }
  | { kind: 'roll-again' }
  | { kind: 'joker' }
  | { kind: 'youngest'; player: string };

/** One button on a card. */
export type Outcome = {
  label: string;
  steps: Step[];
  /** Small line below the label. Written from the steps when missing. */
  note?: string;
};

/** Rules that change how drinks are counted while they are active. */
export type Modifier =
  | { kind: 'double'; player: string; once?: boolean }
  | { kind: 'double-odd' }
  | { kind: 'immune'; player: string }
  /** `to` drinks the sips `from` would have to drink. */
  | { kind: 'stand-in'; from: string; to: string; once?: boolean }
  /** The whole group drinks as soon as one of them has to. */
  | { kind: 'together'; players: string[]; sipsOnly?: boolean }
  /** `follower` drinks whatever `leader` drinks, but not the other way round. */
  | { kind: 'follow'; leader: string; follower: string }
  /** Takes one sip off everybody who has to drink. */
  | { kind: 'black-hole'; player: string }
  | { kind: 'triple-give'; player: string }
  | { kind: 'mirror'; player: string }
  | { kind: 'avenger'; player: string }
  | { kind: 'caesar'; player: string }
  | { kind: 'thief'; player: string };

/** What breaking a rule costs, counted from the list of active rules. */
export type Penalty = {
  label: string;
  drink: Drink;
  /** Who can be caught. With a single name nobody has to be tapped. */
  who: string[];
  /** The rule is used up after one penalty. */
  once?: boolean;
};

export type EffectDraft = {
  /** Short version for the chip above the card. */
  title: string;
  text: string;
  /** Lifetime in cards (card modes) or turns (Drinkopoly). Missing = until the game ends. */
  lasts?: number;
  /** For rules that name a time instead. */
  minutes?: number;
  modifier?: Modifier;
  penalty?: Penalty;
  /** Card that appears when the rule runs out. */
  ending?: { text: string; outcomes?: Outcome[] };
  /** Only one rule of the same kind can be active; a new one takes over. */
  replaces?: string;
};

export type Effect = EffectDraft & { id: string; left?: number; endsAt?: number };
