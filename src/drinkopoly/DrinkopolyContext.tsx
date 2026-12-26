import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import type { Round } from '../game/GameContext';
import { addCounted, book, emptyTotals, type Totals } from '../play/ledger';
import type { Run } from '../play/run';
import type { BoardAction, Counted, Drink, Effect, Outcome, Tally } from '../play/types';
import { cards } from './cards';
import { fields, BOARD_SIZE } from './fields';
import type { Turn } from './plays';
import { inSips } from './scoring';
import type { BoardField, DrinkopolyCard, Pawn } from './types';

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export type Settings = {
  defaultPenalty: number;
  kurzeRatio: number;
};

type GameState = {
  pawns: Pawn[];
  totals: Totals;
  effects: Effect[];
  activeIndex: number;
  /** The field whose task is open. */
  fieldIndex: number | null;
  card: DrinkopolyCard | null;
  drawPile: DrinkopolyCard[];
  discardPile: DrinkopolyCard[];
  /** What everybody drank last - a joker takes exactly that back. */
  lastDrinks: Record<string, Drink>;
  youngest: string | null;
};

/** Undo takes back the counted drinks only, so corrections on the beer mat stay. */
type HistoryItem = { before: GameState; counted: Counted[] };

type DrinkopolyContextValue = {
  players: string[];
  pawns: Pawn[];
  totals: Totals;
  effects: Effect[];
  activePawn: Pawn;
  field: BoardField | null;
  card: DrinkopolyCard | null;
  /** The buttons for the open field or card. */
  outcomes: Outcome[];
  /** Changes with every task, so the card is dealt anew. */
  taskKey: string;
  round: Round | null;
  settings: Settings;
  setSettings: (settings: Settings) => void;
  finished: boolean;
  endGame: () => void;
  land: (steps: number) => void;
  finish: (run: Run) => void;
  /** "Ich setze aus" - no penalty, next player. */
  passTurn: () => void;
  breakRule: (effect: Effect, player: string) => void;
  endRule: (effect: Effect) => void;
  lastDrinks: Record<string, Drink>;
  useJoker: (player: string) => void;
  correct: (player: string, kind: keyof Tally, by: number) => void;
  canUndo: boolean;
  undo: () => void;
};

const DrinkopolyContext = createContext<DrinkopolyContextValue | undefined>(undefined);

export function DrinkopolyProvider({ names, children }: { names: string[]; children: ReactNode }) {
  const [state, setState] = useState<GameState>(() => ({
    pawns: names.map((name) => ({ name, position: 0, distance: 0, sittingOut: false, jokers: 0, fines: 0 })),
    totals: emptyTotals(names),
    effects: [],
    activeIndex: 0,
    fieldIndex: null,
    card: null,
    drawPile: shuffle(cards),
    discardPile: [],
    lastDrinks: {},
    youngest: null,
  }));
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [settings, setSettings] = useState<Settings>({ defaultPenalty: 3, kurzeRatio: 3 });
  const [finished, setFinished] = useState(false);
  const [round, setRound] = useState<Round | null>(null);
  const roundId = useRef(0);
  const taskId = useRef(0);

  const activePawn = state.pawns[state.activeIndex];
  const field = state.fieldIndex === null ? null : fields[state.fieldIndex];

  const change = (counted: Counted[], next: (prev: GameState) => GameState) => {
    setHistory((prev) => [...prev, { before: state, counted }]);
    setState(next(state));
  };

  const show = useCallback((counted: Counted[]) => {
    if (counted.length === 0) return;
    roundId.current += 1;
    setRound({ id: roundId.current, counted });
  }, []);

  const land = (steps: number) => {
    taskId.current += 1;
    change([], (prev) => openField(moveActive(prev, steps)));
  };

  const finish = (run: Run) => {
    const stays = run.board.some((a) => a.kind === 'move' || a.kind === 'go' || a.kind === 'roll-again');
    const booked = book(state.effects, run, { tick: !stays });
    taskId.current += 1;
    change(booked.counted, (prev) => {
      const fines = (name: string) =>
        run.entries
          .filter((entry) => entry.fine && entry.player === name)
          .reduce((sum, entry) => sum + inSips(entry.drink, settings.kurzeRatio), 0);
      let next: GameState = {
        ...prev,
        totals: addCounted(prev.totals, booked.counted),
        effects: booked.effects,
        lastDrinks: remember(prev.lastDrinks, booked.counted),
        pawns: prev.pawns.map((pawn) => ({ ...pawn, fines: pawn.fines + fines(pawn.name) })),
        fieldIndex: null,
        card: null,
      };
      for (const action of run.board) next = act(next, action);
      return stays ? next : nextPlayer(next);
    });
    show(booked.counted);
  };

  const passTurn = () => {
    const booked = book(state.effects, { entries: [] }, { tick: true });
    change([], (prev) => nextPlayer({ ...prev, effects: booked.effects, fieldIndex: null, card: null }));
  };

  const breakRule = (effect: Effect, player: string) => {
    if (!effect.penalty) return;
    const booked = book(state.effects, { entries: [{ player, drink: effect.penalty.drink }] }, { tick: false });
    change(booked.counted, (prev) => ({
      ...prev,
      totals: addCounted(prev.totals, booked.counted),
      effects: booked.effects,
      lastDrinks: remember(prev.lastDrinks, booked.counted),
    }));
    show(booked.counted);
  };

  const endRule = (effect: Effect) =>
    change([], (prev) => ({ ...prev, effects: prev.effects.filter((e) => e.id !== effect.id) }));

  const useJoker = (player: string) => {
    const saved = state.lastDrinks[player];
    if (!saved) return;
    const { sips = 0, shots = 0, ex = 0 } = saved;
    const back: Counted[] = [{ player, drink: { sips: -sips, shots: -shots, ex: -ex }, notes: [] }];
    change(back, (prev) => {
      const { [player]: _, ...lastDrinks } = prev.lastDrinks;
      return {
        ...prev,
        totals: addCounted(prev.totals, back),
        lastDrinks,
        pawns: prev.pawns.map((pawn) => (pawn.name === player ? { ...pawn, jokers: pawn.jokers - 1 } : pawn)),
      };
    });
  };

  const correct = (player: string, kind: keyof Tally, by: number) =>
    setState((prev) => {
      const tally = prev.totals[player];
      return { ...prev, totals: { ...prev.totals, [player]: { ...tally, [kind]: Math.max(0, tally[kind] + by) } } };
    });

  const undo = () => {
    const last = history[history.length - 1];
    if (!last) return;
    taskId.current += 1;
    setHistory((prev) => prev.slice(0, -1));
    setState((prev) => ({ ...last.before, totals: addCounted(prev.totals, last.counted, -1) }));
    setRound(null);
  };

  const turn = turnOf(state, settings);

  return (
    <DrinkopolyContext.Provider
      value={{
        players: names,
        pawns: state.pawns,
        totals: state.totals,
        effects: state.effects,
        activePawn,
        field,
        card: state.card,
        outcomes: field ? (state.card ?? field).play?.(turn) ?? [] : [],
        taskKey: `task-${taskId.current}`,
        round,
        settings,
        setSettings,
        finished,
        endGame: () => setFinished(true),
        land,
        finish,
        passTurn,
        breakRule,
        endRule,
        lastDrinks: state.lastDrinks,
        useJoker,
        correct,
        canUndo: history.length > 0,
        undo,
      }}
    >
      {children}
    </DrinkopolyContext.Provider>
  );
}

export function useDrinkopoly() {
  const ctx = useContext(DrinkopolyContext);
  if (!ctx) throw new Error('useDrinkopoly must be used within a DrinkopolyProvider');
  return ctx;
}

// ------------------------------------------------------------- board logic ---

const wrap = (position: number) => ((position % BOARD_SIZE) + BOARD_SIZE) % BOARD_SIZE;

function moveActive(state: GameState, by: number): GameState {
  return {
    ...state,
    pawns: state.pawns.map((pawn, i) =>
      i === state.activeIndex
        ? { ...pawn, position: wrap(pawn.position + by), distance: pawn.distance + by }
        : pawn,
    ),
  };
}

/** Opens the field the active pawn stands on and draws a card if there is one. */
function openField(state: GameState): GameState {
  const fieldIndex = state.pawns[state.activeIndex].position;
  if (fields[fieldIndex].type !== 'card') return { ...state, fieldIndex, card: null };
  const pile = state.drawPile.length > 0 ? state.drawPile : shuffle(state.discardPile);
  const discardPile = state.drawPile.length > 0 ? state.discardPile : [];
  const [card, ...drawPile] = pile;
  return { ...state, fieldIndex, card, drawPile, discardPile: [...discardPile, card] };
}

function act(state: GameState, action: BoardAction): GameState {
  const active = state.pawns[state.activeIndex];
  const changePawn = (name: string, changes: (pawn: Pawn) => Partial<Pawn>) => ({
    ...state,
    pawns: state.pawns.map((pawn) => (pawn.name === name ? { ...pawn, ...changes(pawn) } : pawn)),
  });
  switch (action.kind) {
    case 'move':
      return openField(moveActive(state, action.by));
    case 'go':
      // Both "go to" fields send the pawn back, never a lap ahead.
      return openField(moveActive(state, -wrap(active.position - action.to)));
    case 'swap': {
      const other = state.pawns.find((pawn) => pawn.name === action.other);
      if (!other) return state;
      return {
        ...state,
        pawns: state.pawns.map((pawn) => {
          const from = pawn === active ? other : pawn === other ? active : pawn;
          return { ...pawn, position: from.position, distance: from.distance };
        }),
      };
    }
    case 'sit-out':
      return changePawn(active.name, () => ({ sittingOut: true }));
    case 'joker':
      return changePawn(active.name, (pawn) => ({ jokers: pawn.jokers + 1 }));
    case 'youngest':
      return { ...state, youngest: action.player };
    case 'roll-again':
      return state;
  }
}

function nextPlayer(state: GameState): GameState {
  let { activeIndex } = state;
  const pawns = [...state.pawns];
  for (;;) {
    activeIndex = (activeIndex + 1) % pawns.length;
    if (!pawns[activeIndex].sittingOut) return { ...state, pawns, activeIndex };
    pawns[activeIndex] = { ...pawns[activeIndex], sittingOut: false };
  }
}

const remember = (lastDrinks: Record<string, Drink>, counted: Counted[]) => ({
  ...lastDrinks,
  ...Object.fromEntries(counted.map(({ player, drink }) => [player, drink])),
});

function turnOf({ pawns, activeIndex, youngest }: GameState, settings: Settings): Turn {
  const at = (index: number) => pawns[(index + pawns.length) % pawns.length].name;
  const distances = pawns.map((pawn) => pawn.distance);
  const level = (distance: number) => pawns.filter((pawn) => pawn.distance === distance).map((pawn) => pawn.name);
  return {
    name: at(activeIndex),
    players: pawns.map((pawn) => pawn.name),
    left: at(activeIndex - 1),
    right: at(activeIndex + 1),
    first: level(Math.max(...distances)),
    last: level(Math.min(...distances)),
    penalty: settings.defaultPenalty,
    youngest,
  };
}
