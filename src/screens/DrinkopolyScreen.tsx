import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  BackHandler,
  Easing,
  Image,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import BrushButton from '../components/BrushButton';
import Cap from '../components/Cap';
import CardStage from '../components/CardStage';
import CardText from '../components/CardText';
import DeckelBadge from '../components/deckel/DeckelBadge';
import DeckelPanel from '../components/deckel/DeckelPanel';
import { Die } from '../components/dock/chance';
import Dock from '../components/dock/Dock';
import Board from '../components/drinkopoly/Board';
import { IntroPanel, SettingsPanel, StatsPanel } from '../components/drinkopoly/panels';
import PlayingCard from '../components/PlayingCard';
import RoundSplash from '../components/RoundSplash';
import RulesPanel from '../components/rules/RulesPanel';
import RulesStrip from '../components/rules/RulesStrip';
import TableTop from '../components/TableTop';
import Tap from '../components/Tap';
import TopBar, { RoundButton } from '../components/TopBar';
import Txt from '../components/Txt';
import { DrinkopolyProvider, useDrinkopoly } from '../drinkopoly/DrinkopolyContext';
import { BOARD_SIZE, fields } from '../drinkopoly/fields';
import type { BoardField, DrinkopolyCard } from '../drinkopoly/types';
import { toSegments } from '../play/segments';
import { drinkText, isNothing } from '../play/steps';
import { useRunner } from '../play/useRunner';
import { icons } from '../theme/art';
import { boardCardLook, boardFieldLook } from '../theme/cardLooks';
import { buzz, useEntrance, useReducedMotion, useSettled, useValue } from '../theme/motion';
import { colors, MAX_WIDTH } from '../theme/theme';

const HYDRATION_INTERVAL_MS = 20 * 60 * 1000;
const ROLL_MS = 1150;
const HOP_MS = 270;
/** Time to see the field up close before its card is dealt. */
const LANDING_MS = 850;

type Props = { players: string[]; onExit: () => void };

export default function DrinkopolyScreen({ players, onExit }: Props) {
  return (
    <DrinkopolyProvider names={players}>
      <BoardTable onExit={onExit} />
    </DrinkopolyProvider>
  );
}

type Move = { phase: 'rolling' | 'hopping'; roll: number; from: number; step: number };
type Panel = 'intro' | 'deckel' | 'rules' | 'stats' | 'settings';

function BoardTable({ onExit }: { onExit: () => void }) {
  const game = useDrinkopoly();
  const { players, pawns, activePawn, effects, field, card, outcomes, taskKey, totals } = game;
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [panel, setPanel] = useState<Panel | null>('intro');
  const [move, setMove] = useState<Move | null>(null);
  const [peek, setPeek] = useState<number | null>(null);
  const [thirsty, setThirsty] = useState(false);
  const throwing = useValue(0);
  /** The pawn takes a moment to arrive, so it needs the latest version when it does. */
  const land = useRef(game.land);
  useEffect(() => {
    land.current = game.land;
  });

  const calm = !move && !field;
  const settled = useSettled(`${calm}/${taskKey}`);
  const task = useOpenTask(field, taskKey);
  const runner = useRunner({ taskKey, outcomes, players, effects, onFinish: game.finish });
  const face = useMemo(
    () => (task && field ? { field, card, outcomes } : null),
    // Buttons are built anew on every render, the card itself only changes with the task.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [task, taskKey],
  );

  useEffect(() => {
    const timer = setInterval(() => setThirsty(true), HYDRATION_INTERVAL_MS);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      setPanel('deckel');
      return true;
    });
    return () => back.remove();
  }, []);

  const roll = () => {
    if (move || field) return;
    const number = 1 + Math.floor(Math.random() * 6);
    setPeek(null);
    setMove({ phase: 'rolling', roll: number, from: activePawn.position, step: 0 });
    throwing.setValue(0);
    Animated.timing(throwing, {
      toValue: 1,
      duration: ROLL_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  };

  useEffect(() => {
    if (!move) return;
    const { phase, step, roll: number } = move;
    if (phase === 'rolling') {
      const timer = setTimeout(() => {
        buzz(35);
        setMove({ ...move, phase: 'hopping' });
      }, ROLL_MS + 450);
      return () => clearTimeout(timer);
    }
    const timer = setTimeout(
      () => {
        if (step < number) {
          buzz(12);
          setMove({ ...move, step: step + 1 });
        } else {
          setMove(null);
          land.current(number);
        }
      },
      step === 0 ? 350 : HOP_MS,
    );
    return () => clearTimeout(timer);
  }, [move]);

  const shownPawns = move
    ? pawns.map((pawn) =>
        pawn.name === activePawn.name ? { ...pawn, position: (move.from + move.step) % BOARD_SIZE } : pawn,
      )
    : pawns;
  const focus = move?.phase === 'hopping' ? (move.from + move.step) % BOARD_SIZE : (field?.index ?? null);

  if (game.finished) {
    return (
      <TableTop>
        <StatsPanel
          pawns={pawns}
          totals={totals}
          sipsPerShot={game.settings.kurzeRatio}
          finished
          onClose={onExit}
        />
      </TableTop>
    );
  }

  const boardSize = Math.min(window.width - 28, window.height * 0.52, MAX_WIDTH);
  const jokers = pawns.filter((pawn) => pawn.jokers > 0);
  const mayPass =
    field?.corner !== 'ausnuechterung' && !(card && outcomes.some((o) => o.steps.some(isJoker)));

  return (
    <TableTop>
      <SafeAreaView style={styles.boardSpot}>
        <Board
          size={boardSize}
          pawns={shownPawns}
          activeName={activePawn.name}
          focus={focus}
          landed={move ? null : (field?.index ?? null)}
          onFieldPress={(index) => calm && setPeek(peek === index ? null : index)}
        />
        {peek !== null && calm && <FieldSign field={fields[peek]} onClose={() => setPeek(null)} />}
        {move && <ThrownDie value={move.roll} t={throwing} leaving={move.phase === 'hopping'} />}
      </SafeAreaView>
      <Dimmer on={face !== null} />

      {/* Lies over the board; the gaps let taps through to the fields. */}
      <View
        style={[
          styles.screen,
          { paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right },
        ]}
        pointerEvents="box-none"
      >
        <TopBar
          onBack={() => setPanel('deckel')}
          backLabel="Bierdeckel und Spielende"
          right={
            <>
              {!face && <RoundButton icon="trophy" label="Auswertung" onPress={() => setPanel('stats')} />}
              {!face && (
                <RoundButton icon="gear" label="Einstellungen" onPress={() => setPanel('settings')} />
              )}
              <DeckelBadge totals={totals} onPress={() => setPanel('deckel')} />
            </>
          }
        >
          {face && (
            <View style={styles.taskHead}>
              <Cap name={activePawn.name} index={players.indexOf(activePawn.name)} size={34} />
              <Txt font="bold" size={18} numberOfLines={1} style={styles.shrink}>
                {`${activePawn.name} ist dran`}
              </Txt>
            </View>
          )}
        </TopBar>
        <View style={[styles.strip, face && effects.length === 0 && styles.noStrip]} pointerEvents="box-none">
          <RulesStrip effects={effects} onOpen={() => setPanel('rules')} />
        </View>
        {!face && (
          <TurnSign key={activePawn.name} name={activePawn.name} index={players.indexOf(activePawn.name)} />
        )}

        <View style={styles.card} pointerEvents={face ? 'auto' : 'none'}>
          <CardStage
            cardKey={face ? taskKey : 'none'}
            value={face}
            render={(value) => <TaskCard {...value} />}
          />
        </View>

        {face ? (
          <Dock
            runner={runner}
            outcomes={outcomes}
            everyone={players}
            links={[
              ...(mayPass ? [{ label: 'Ich setze aus (keine Strafe)', onPress: game.passTurn }] : []),
              ...(game.canUndo ? [{ label: '‹ Zug zurück', onPress: game.undo }] : []),
            ]}
          />
        ) : (
          <View
            style={[styles.footer, { paddingBottom: insets.bottom }]}
            pointerEvents={settled ? 'box-none' : 'none'}
          >
            {calm && (
              <>
                {jokers.map((pawn) => (
                  <Joker
                    key={pawn.name}
                    name={pawn.name}
                    count={pawn.jokers}
                    drunk={game.lastDrinks[pawn.name]}
                    onUse={() => game.useJoker(pawn.name)}
                  />
                ))}
                <BrushButton label="Würfeln" big inviting style={styles.roll} onPress={roll} />
              </>
            )}
            <View style={styles.undo}>
              {calm && game.canUndo && (
                <Pressable onPress={game.undo} hitSlop={10} accessibilityRole="button">
                  <Txt size={15}>‹ Letzten Zug zurücknehmen</Txt>
                </Pressable>
              )}
            </View>
          </View>
        )}
      </View>

      <RoundSplash round={game.round} everyone={players} />
      {thirsty && <WaterReminder onClose={() => setThirsty(false)} />}

      {panel === 'intro' && <IntroPanel onClose={() => setPanel(null)} />}
      {panel === 'stats' && (
        <StatsPanel
          pawns={pawns}
          totals={totals}
          sipsPerShot={game.settings.kurzeRatio}
          finished={false}
          onClose={() => setPanel(null)}
        />
      )}
      {panel === 'settings' && (
        <SettingsPanel
          settings={game.settings}
          onChange={game.setSettings}
          onEndGame={game.endGame}
          onClose={() => setPanel(null)}
        />
      )}
      {panel === 'deckel' && (
        <DeckelPanel
          players={players}
          totals={totals}
          effects={effects}
          onCorrect={game.correct}
          onClose={() => setPanel(null)}
          onExit={game.endGame}
        />
      )}
      {panel === 'rules' && effects.length > 0 && (
        <RulesPanel
          effects={effects}
          everyone={players}
          unit={['Zug', 'Züge']}
          onBreak={game.breakRule}
          onEnd={game.endRule}
          onClose={() => setPanel(null)}
        />
      )}
    </TableTop>
  );
}

const isJoker = (step: { kind: string; action?: { kind: string } }) =>
  step.kind === 'board' && step.action?.kind === 'joker';

/** The card is dealt a moment after landing, so everybody sees the field first. */
function useOpenTask(field: BoardField | null, taskKey: string): boolean {
  const [openKey, setOpenKey] = useState<string | null>(null);
  const waiting = field !== null;
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => setOpenKey(taskKey), LANDING_MS);
    return () => clearTimeout(timer);
  }, [waiting, taskKey]);
  return waiting && openKey === taskKey;
}

// ------------------------------------------------------------------- parts ---

type Face = { field: BoardField; card: DrinkopolyCard | null; outcomes: Parameters<typeof boardCardLook>[1] };

function TaskCard({ field, card, outcomes }: Face) {
  const look = card ? boardCardLook(card.category, outcomes) : boardFieldLook(field);
  const text = card?.text ?? field.rule ?? field.title;
  return (
    <PlayingCard look={look} length={text.length}>
      {(size) => <CardText segments={toSegments(text)} size={size} color={look.text} accent={look.accent} />}
    </PlayingCard>
  );
}

function Dimmer({ on }: { on: boolean }) {
  const dim = useValue(0);
  useEffect(() => {
    Animated.timing(dim, { toValue: on ? 1 : 0, duration: 260, useNativeDriver: true }).start();
  }, [dim, on]);
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.dim, { opacity: dim }]} />
  );
}

function TurnSign({ name, index }: { name: string; index: number }) {
  const enter = useEntrance(null, { bounciness: 10, speed: 12 });
  return (
    <Animated.View
      style={[
        styles.turn,
        { transform: [{ translateX: enter.interpolate({ inputRange: [0, 1], outputRange: [-320, 0] }) }] },
      ]}
    >
      <Cap name={name} index={index} size={44} />
      <Txt font="display" size={26} numberOfLines={1} style={styles.turnText}>
        {`${name} ist dran`}
      </Txt>
    </Animated.View>
  );
}

/** The die rolls across the board and is swept away when the pawn sets off. */
function ThrownDie({ value, t, leaving }: { value: number; t: Animated.Value; leaving: boolean }) {
  const { width } = useWindowDimensions();
  const still = useReducedMotion();
  const away = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (leaving)
      Animated.timing(away, { toValue: 1, duration: still ? 1 : 260, useNativeDriver: true }).start();
  }, [away, leaving, still]);
  return (
    <View style={styles.dieSpot} pointerEvents="none">
      <Animated.View
        style={{
          opacity: away.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
          transform: [
            { translateX: t.interpolate({ inputRange: [0, 0.8, 1], outputRange: [-width * 0.75, 0, 0] }) },
            { scale: away.interpolate({ inputRange: [0, 1], outputRange: [1, 0.4] }) },
          ],
        }}
      >
        <Die value={value} t={t} size={118} />
      </Animated.View>
    </View>
  );
}

/** What a field says, for looking around before rolling. */
function FieldSign({ field, onClose }: { field: BoardField; onClose: () => void }) {
  const pop = useEntrance(field.index, { bounciness: 12, speed: 18 });
  return (
    <View style={styles.dieSpot} pointerEvents="box-none">
      <Animated.View style={{ transform: [{ scale: pop }] }}>
        <Tap onPress={onClose} accessibilityLabel={field.title} inner={styles.sign}>
          <Txt font="bold" size={17} color={colors.ink} center>
            {field.title}
          </Txt>
          {!!field.rule && (
            <Txt size={16} color={colors.ink} center>
              {field.rule}
            </Txt>
          )}
        </Tap>
      </Animated.View>
    </View>
  );
}

type JokerProps = { name: string; count: number; drunk?: Parameters<typeof drinkText>[0]; onUse: () => void };

function Joker({ name, count, drunk, onUse }: JokerProps) {
  const useful = !!drunk && !isNothing(drunk);
  return (
    <Tap onPress={onUse} disabled={!useful} inner={[styles.joker, !useful && styles.idle]}>
      <Image source={icons.joker} style={styles.jokerIcon} fadeDuration={0} />
      <Txt size={15} color={colors.ink} numberOfLines={1} style={styles.shrink}>
        {useful
          ? `${name}: ${drinkText(drunk)} streichen`
          : `${name} hat ${count === 1 ? 'einen Joker' : `${count} Joker`}`}
      </Txt>
    </Tap>
  );
}

function WaterReminder({ onClose }: { onClose: () => void }) {
  const rise = useEntrance(null, { bounciness: 10, speed: 10 });
  return (
    <Animated.View
      style={[
        styles.water,
        { transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [-140, 0] }) }] },
      ]}
    >
      <Txt size={16} color={colors.ink} style={styles.shrink}>
        Zwischendurch Wasser trinken.
      </Txt>
      <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button">
        <Txt font="bold" size={17} color="#1546A8">
          OK
        </Txt>
      </Pressable>
    </Animated.View>
  );
}

const centered = { width: '100%' as const, maxWidth: MAX_WIDTH, alignSelf: 'center' as const };

const styles = StyleSheet.create({
  screen: { flex: 1 },
  /** Clips the enlarged board at the edge of the screen. */
  boardSpot: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  strip: { ...centered, minHeight: 40, justifyContent: 'center', paddingHorizontal: 12 },
  noStrip: { minHeight: 8 },
  turn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 10,
    maxWidth: '94%',
    backgroundColor: colors.smoke,
    borderRadius: 30,
    paddingLeft: 6,
    paddingRight: 20,
    paddingVertical: 5,
  },
  turnText: { flexShrink: 1, lineHeight: 36 },
  footer: { ...centered, alignItems: 'center', gap: 8, paddingHorizontal: 14 },
  roll: { minWidth: 250 },
  undo: { minHeight: 34, justifyContent: 'center' },
  dim: { backgroundColor: 'rgba(20,8,14,0.88)' },
  taskHead: { flexDirection: 'row', alignItems: 'center', gap: 8, maxWidth: '100%' },
  shrink: { flexShrink: 1 },
  card: { ...centered, flex: 1, paddingHorizontal: 14 },
  dieSpot: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  sign: {
    maxWidth: 270,
    backgroundColor: colors.cream,
    borderWidth: 4,
    borderColor: colors.ink,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 10,
    boxShadow: '0 8px 20px rgba(0,0,0,0.6)',
  },
  joker: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.amberLight,
    borderWidth: 3,
    borderColor: colors.ink,
    borderRadius: 18,
    paddingRight: 14,
    paddingLeft: 6,
    height: 38,
  },
  jokerIcon: { width: 28, height: 28 },
  idle: { opacity: 0.6 },
  water: {
    position: 'absolute',
    top: 64,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    maxWidth: '92%',
    backgroundColor: '#BFE6FF',
    borderWidth: 4,
    borderColor: colors.ink,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
});
