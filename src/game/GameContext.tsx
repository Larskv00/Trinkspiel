import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { addCounted, book, emptyTotals, type Totals } from '../play/ledger';
import type { Run } from '../play/run';
import { toSegments } from '../play/segments';
import type { Counted, Effect, Tally } from '../play/types';
import { buildDeck, canBeStolen, drawCard, stealCard, type DrawnCard } from './deck';
import { nothing } from './plays';

type GameState = {
  totals: Totals;
  effects: Effect[];
  /** Rules that just ran out; each gets its own card before the deck goes on. */
  endings: Effect[];
  cardIndex: number;
};

/**
 * What one tap changed. Only the counted drinks are taken back by undo, so
 * corrections somebody made on the beer mat in between are kept.
 */
type HistoryItem = {
  kind: 'card' | 'penalty';
  counted: Counted[];
  before: Pick<GameState, 'effects' | 'endings' | 'cardIndex'>;
};

/** The drinks of the last tap, for the wave on screen. */
export type Round = { id: number; counted: Counted[] };

type GameContextValue = {
  players: string[];
  totals: Totals;
  effects: Effect[];
  drawn: DrawnCard;
  /** Changes with every new card, also for cards that end a rule. */
  cardKey: string;
  cardNumber: number;
  round: Round | null;
  undoable: HistoryItem['kind'] | null;
  finish: (run: Run) => void;
  breakRule: (effect: Effect, player: string) => void;
  endRule: (effect: Effect) => void;
  /** Set while somebody could take over the current card. */
  thief: string | null;
  steal: () => void;
  correct: (player: string, kind: keyof Tally, by: number) => void;
  undo: () => void;
};

const GameContext = createContext<GameContextValue | undefined>(undefined);

export function GameProvider({
  players,
  multiplier,
  children,
}: {
  players: string[];
  multiplier: number;
  children: ReactNode;
}) {
  const deck = useMemo(() => buildDeck(), []);
  const [state, setState] = useState<GameState>(() => ({
    totals: emptyTotals(players),
    effects: [],
    endings: [],
    cardIndex: 0,
  }));
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [round, setRound] = useState<Round | null>(null);
  /** Cards keep their names and amounts when somebody goes back. */
  const drawnCards = useRef(new Map<number, DrawnCard>());
  const [, redraw] = useState(0);
  const roundId = useRef(0);

  const { cardIndex, effects, endings } = state;
  if (!drawnCards.current.has(cardIndex)) {
    drawnCards.current.set(cardIndex, drawCard(deck[cardIndex % deck.length], players, multiplier));
  }
  const ending = endings[0];
  const drawn = useMemo(
    () => (ending ? endingCard(ending) : drawnCards.current.get(cardIndex)!),
    // A stolen card replaces the drawn one under the same index.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ending, cardIndex, drawnCards.current.get(cardIndex)],
  );

  const show = useCallback((counted: Counted[]) => {
    if (counted.length === 0) return;
    roundId.current += 1;
    setRound({ id: roundId.current, counted });
  }, []);

  const remember = (kind: HistoryItem['kind'], counted: Counted[]) =>
    setHistory((prev) => [...prev, { kind, counted, before: { effects, endings, cardIndex } }]);

  const finish = (run: Run) => {
    const booked = book(effects, run, { tick: !ending });
    remember('card', booked.counted);
    setState((prev) => ({
      totals: addCounted(prev.totals, booked.counted),
      effects: booked.effects,
      endings: [...(ending ? endings.slice(1) : endings), ...booked.ended.filter((e) => e.ending)],
      cardIndex: ending ? cardIndex : cardIndex + 1,
    }));
    show(booked.counted);
  };

  const breakRule = (effect: Effect, player: string) => {
    if (!effect.penalty) return;
    const booked = book(
      effects,
      { entries: [{ player, drink: effect.penalty.drink }], used: effect.penalty.once ? [effect.id] : [] },
      { tick: false },
    );
    remember('penalty', booked.counted);
    setState((prev) => ({
      ...prev,
      totals: addCounted(prev.totals, booked.counted),
      effects: booked.effects,
    }));
    show(booked.counted);
  };

  const endRule = (effect: Effect) =>
    setState((prev) => ({ ...prev, effects: prev.effects.filter((e) => e.id !== effect.id) }));

  const thiefEffect = ending
    ? undefined
    : effects.find((e) => e.modifier?.kind === 'thief' && canBeStolen(drawn, e.modifier.player));
  const thief = thiefEffect?.modifier?.kind === 'thief' ? thiefEffect.modifier.player : null;

  const steal = () => {
    if (!thief || !thiefEffect) return;
    drawnCards.current.set(cardIndex, stealCard(drawn, thief, players));
    endRule(thiefEffect);
    redraw((n) => n + 1);
  };

  const correct = (player: string, kind: keyof Tally, by: number) =>
    setState((prev) => {
      const tally = prev.totals[player];
      return { ...prev, totals: { ...prev.totals, [player]: { ...tally, [kind]: Math.max(0, tally[kind] + by) } } };
    });

  const undo = () => {
    const last = history[history.length - 1];
    if (!last) return;
    setHistory((prev) => prev.slice(0, -1));
    setState((prev) => ({ totals: addCounted(prev.totals, last.counted, -1), ...last.before }));
    setRound(null);
  };

  return (
    <GameContext.Provider
      value={{
        players,
        totals: state.totals,
        effects,
        drawn,
        cardKey: ending ? `ending-${ending.id}` : `card-${cardIndex}`,
        cardNumber: cardIndex + 1,
        round,
        undoable: history[history.length - 1]?.kind ?? null,
        finish,
        breakRule,
        endRule,
        thief,
        steal,
        correct,
        undo,
      }}
    >
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used within a GameProvider');
  return ctx;
}

/** The card that says a rule is over. */
function endingCard(effect: Effect): DrawnCard {
  const text = effect.ending?.text ?? '';
  const outcomes = effect.ending?.outcomes ?? [nothing()];
  return {
    card: { id: effect.id, category: 'virus', render: 'ending', text, play: () => outcomes },
    text: toSegments(text),
    solution: [],
    outcomes,
    skip: null,
    names: { name: '', name2: '', name3: '', name4: '' },
    sips: 0,
  };
}
