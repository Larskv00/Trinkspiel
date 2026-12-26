import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, StyleSheet, View } from 'react-native';
import { describe } from '../../play/steps';
import { art, dieFaces } from '../../theme/art';
import { buzz, useReducedMotion, useValue } from '../../theme/motion';
import { colors } from '../../theme/theme';
import BeerGlass from '../BeerGlass';
import BrushButton from '../BrushButton';
import Cap from '../Cap';
import Outlined from '../Outlined';
import Txt from '../Txt';
import { Ask, styles as shared, type QuestionProps } from './questions';

type ChanceProps<K extends 'slot' | 'coin' | 'dice' | 'roll-off' | 'timer'> = QuestionProps<K> & {
  /** The button for it was already tapped. */
  autoplay: boolean;
};

/** How long the result stays before the card goes on. */
const READING_TIME = 1500;

const between = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));

/** Starts by itself if the button was already tapped and moves on once the result was seen. */
function useThrow<T>({
  autoplay,
  duration,
  draw,
  onDone,
}: {
  autoplay: boolean;
  duration: number;
  draw: () => T;
  onDone: (result: T) => void;
}) {
  const [result, setResult] = useState<T | null>(null);
  const [landed, setLanded] = useState(false);
  const t = useValue(0);
  const still = useReducedMotion();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const go = () => {
    if (result !== null) return;
    const drawn = draw();
    setResult(drawn);
    Animated.timing(t, {
      toValue: 1,
      duration: still ? 1 : duration,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (!finished) return;
      setLanded(true);
      buzz([0, 30, 50, 30]);
      timer.current = setTimeout(() => onDone(drawn), READING_TIME);
    });
  };
  useEffect(() => {
    if (autoplay) go();
    return () => {
      clearTimeout(timer.current);
      t.stopAnimation();
    };
    // Starts once, when the question comes up.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { t, result, landed, go };
}

function Result({ children }: { children: string }) {
  return (
    <Txt font="bold" size={20} center style={styles.result}>
      {children || ' '}
    </Txt>
  );
}

// ------------------------------------------------------------ slot machine ---

const SLOT = { width: 270, height: 144 };
const CELL = 72;
const STOPS = 26;

export function SlotQuestion({ question, everyone, autoplay, onAnswer }: ChanceProps<'slot'>) {
  const { min, max, then } = question;
  const { t, result, landed, go } = useThrow({
    autoplay,
    duration: 2300,
    draw: () => between(min, max),
    onDone: (value) => onAnswer({ kind: 'number', value }),
  });
  // The strip that rolls past the window; the drawn number is the last one.
  const [strip] = useState(() => Array.from({ length: STOPS }, () => between(min, max)));
  const numbers = result === null ? strip : [...strip.slice(0, -1), result];

  return (
    <>
      <View style={styles.center}>
        <View style={{ width: SLOT.width, height: SLOT.height }}>
          <View style={styles.reelWindow}>
            <Animated.View
              style={{
                transform: [
                  {
                    translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, -(STOPS - 1) * CELL] }),
                  },
                ],
              }}
            >
              {numbers.map((number, i) => (
                <View key={i} style={styles.reelCell}>
                  <Txt font="display" size={50} color={colors.ink} style={{ lineHeight: CELL }}>
                    {number}
                  </Txt>
                </View>
              ))}
            </Animated.View>
          </View>
          <Image source={art.slot} style={SLOT} resizeMode="stretch" fadeDuration={0} />
        </View>
      </View>
      {result === null ? (
        <View style={shared.buttons}>
          <BrushButton label="Drehen" note={`${min} bis ${max}`} inviting style={shared.main} onPress={go} />
        </View>
      ) : (
        <Result>{landed ? describe(then(result), everyone) : ''}</Result>
      )}
    </>
  );
}

// -------------------------------------------------------------------- coin ---

const TURNS = 9;
const SAMPLES = Array.from({ length: 91 }, (_, i) => i / 90);

export function CoinQuestion({ question, everyone, autoplay, onAnswer }: ChanceProps<'coin'>) {
  const { t, result, landed, go } = useThrow({
    autoplay,
    duration: 1500,
    draw: () => (Math.random() < 0.5 ? 'heads' : 'tails'),
    onDone: (side) => onAnswer({ kind: 'coin', heads: side === 'heads' }),
  });
  // Half turns until it lies flat again; one more shows the other side.
  const halves = TURNS + (result === 'tails' ? 0 : 1);
  const angle = (s: number) => Math.cos(Math.PI * halves * s);
  const facing = t.interpolate({
    inputRange: SAMPLES,
    outputRange: SAMPLES.map((s) => Math.max(0.05, Math.abs(angle(s)))),
  });
  const headsUp = t.interpolate({
    inputRange: SAMPLES,
    outputRange: SAMPLES.map((s) => (angle(s) >= 0 ? 1 : 0)),
  });
  const height = t.interpolate({ inputRange: [0, 0.45, 0.9, 0.95, 1], outputRange: [0, -90, 0, -8, 0] });

  return (
    <>
      <View style={[styles.center, styles.coinRoom]}>
        <Animated.View
          style={{ width: 120, height: 120, transform: [{ translateY: height }, { scaleY: facing }] }}
        >
          <Image source={art.coinTails} style={styles.coin} fadeDuration={0} />
          <Animated.Image
            source={art.coinHeads}
            style={[styles.coin, { opacity: headsUp }]}
            fadeDuration={0}
          />
        </Animated.View>
      </View>
      {result === null ? (
        <View style={shared.buttons}>
          <BrushButton label="Münze werfen" inviting style={shared.main} onPress={go} />
        </View>
      ) : (
        <Result>
          {landed
            ? `${result === 'heads' ? 'Kopf' : 'Zahl'}: ${describe(result === 'heads' ? question.heads : question.tails, everyone)}`
            : ''}
        </Result>
      )}
    </>
  );
}

// -------------------------------------------------------------------- dice ---

/** A die that tumbles and shows its number at the end. */
export function Die({ value, t, size = 96 }: { value: number | null; t: Animated.Value; size?: number }) {
  const [face, setFace] = useState(5);
  useEffect(() => {
    if (value === null) return;
    // Shows random faces while it rolls and settles just before it stops.
    let last = 5;
    const id = t.addListener(({ value: progress }) => {
      const step = Math.floor(progress * 16);
      if (progress > 0.86) setFace(value);
      else if (step !== last) {
        last = step;
        setFace(1 + ((step * 5 + value) % 6));
      }
    });
    return () => t.removeListener(id);
  }, [t, value]);

  return (
    <Animated.View
      style={{
        width: size,
        height: size,
        transform: [
          {
            translateY: t.interpolate({
              inputRange: [0, 0.25, 0.5, 0.68, 0.84, 1],
              outputRange: [0, -size * 0.5, 0, -size * 0.18, 0, 0],
            }),
          },
          { rotate: t.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '720deg'] }) },
          { scale: t.interpolate({ inputRange: [0, 0.25, 0.5, 1], outputRange: [1, 1.12, 1, 1] }) },
        ],
      }}
    >
      <Image
        source={dieFaces[(value !== null && value === face ? value : face) - 1]}
        style={{ width: size, height: size }}
        fadeDuration={0}
      />
    </Animated.View>
  );
}

export function DiceQuestion({ question, everyone, autoplay, onAnswer }: ChanceProps<'dice'>) {
  const { t, result, landed, go } = useThrow({
    autoplay,
    duration: 1200,
    draw: () => between(1, 6),
    onDone: (value) => onAnswer({ kind: 'number', value }),
  });
  return (
    <>
      <Ask>{question.ask}</Ask>
      <View style={[styles.center, styles.dieRoom]}>
        <Die value={result} t={t} />
      </View>
      {result === null ? (
        <View style={shared.buttons}>
          <BrushButton label="Würfeln" inviting style={shared.main} onPress={go} />
        </View>
      ) : (
        <Result>{landed ? describe(question.then(result), everyone) || `Eine ${result}` : ''}</Result>
      )}
    </>
  );
}

/** Everybody rolls at once. Ties for the top are rolled again behind the scenes. */
export function RollOffQuestion({ question, everyone, autoplay, onAnswer }: ChanceProps<'roll-off'>) {
  const { ask, players, then } = question;
  const { t, result, landed, go } = useThrow({
    autoplay,
    duration: 1300,
    draw: () => rollOff(players.length),
    onDone: (rolls) => onAnswer({ kind: 'roll-off', highest: players[rolls.indexOf(Math.max(...rolls))] }),
  });
  const highest = result && players[result.indexOf(Math.max(...result))];
  const crowd = players.length > 8;
  const size = players.length <= 4 ? 58 : crowd ? 34 : 46;

  return (
    <>
      <Ask>{ask}</Ask>
      <View style={styles.rollOff}>
        {players.map((player, i) => (
          <View
            key={player}
            style={[
              styles.roller,
              crowd && styles.crowded,
              { opacity: landed && player !== highest ? 0.45 : 1 },
            ]}
          >
            <Die value={result && result[i]} t={t} size={size} />
            <View style={styles.rollerName}>
              {!crowd && <Cap name={player} index={everyone.indexOf(player)} size={26} />}
              <Txt size={14} numberOfLines={1} style={{ flexShrink: 1 }}>
                {player}
              </Txt>
            </View>
          </View>
        ))}
      </View>
      {result === null ? (
        <View style={shared.buttons}>
          <BrushButton label="Alle würfeln" inviting style={shared.main} onPress={go} />
        </View>
      ) : (
        <Result>{landed && highest ? describe(then(highest), everyone) : ''}</Result>
      )}
    </>
  );
}

/** One roll per player with a single winner. */
export function rollOff(count: number): number[] {
  for (;;) {
    const rolls = Array.from({ length: count }, () => between(1, 6));
    const top = Math.max(...rolls);
    if (rolls.filter((roll) => roll === top).length === 1) return rolls;
    // A big group would tie again and again, so one of the leaders is drawn and gets the only six.
    if (count > 8) {
      const leaders = rolls.flatMap((roll, i) => (roll === top ? [i] : []));
      const winner = leaders[between(0, leaders.length - 1)];
      return rolls.map((roll, i) => (i === winner ? 6 : Math.min(roll, 5)));
    }
  }
}

// ------------------------------------------------------------------- timer ---

/** The glass runs dry while the time is ticking. */
export function TimerQuestion({ question, everyone, autoplay, onAnswer }: ChanceProps<'timer'>) {
  const { seconds, made, failed } = question;
  const [endsAt, setEndsAt] = useState<number | null>(autoplay ? () => Date.now() + seconds * 1000 : null);
  const [left, setLeft] = useState(seconds);
  const level = useValue(1);
  const shake = useValue(0);

  useEffect(() => {
    if (endsAt === null) return;
    Animated.timing(level, {
      toValue: 0,
      duration: seconds * 1000,
      easing: Easing.linear,
      useNativeDriver: true,
      isInteraction: false,
    }).start();
    let shown = seconds;
    const timer = setInterval(() => {
      const now = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      if (now === shown) return;
      shown = now;
      setLeft(now);
      if (now > 0 && now <= 3) buzz(40);
      if (now > 0) return;
      clearInterval(timer);
      buzz([0, 250, 100, 250]);
      Animated.sequence(
        [1, -1, 1, -1, 0].map((toValue) =>
          Animated.timing(shake, { toValue, duration: 60, useNativeDriver: true }),
        ),
      ).start();
    }, 100);
    return () => clearInterval(timer);
  }, [endsAt, seconds, level, shake]);

  const running = endsAt !== null;
  return (
    <>
      <View style={[styles.center, { marginBottom: 4 }]}>
        <Animated.View
          style={{
            transform: [
              { rotate: shake.interpolate({ inputRange: [-1, 1], outputRange: ['-7deg', '7deg'] }) },
            ],
          }}
        >
          <BeerGlass height={150} level={level} />
          <View style={styles.seconds}>
            <Outlined size={52} color={left === 0 ? '#FF7A6B' : colors.foam}>
              {left}
            </Outlined>
          </View>
        </Animated.View>
      </View>
      {left === 0 && (
        <Txt font="bold" size={20} center>
          Die Zeit ist um!
        </Txt>
      )}
      <View style={shared.buttons}>
        {running ? (
          <>
            <BrushButton
              label="Geschafft"
              note={describe(made, everyone) || undefined}
              tone="cream"
              style={shared.main}
              onPress={() => onAnswer({ kind: 'timer', made: true })}
            />
            <BrushButton
              label="Nicht geschafft"
              note={describe(failed, everyone) || undefined}
              style={shared.main}
              onPress={() => onAnswer({ kind: 'timer', made: false })}
            />
          </>
        ) : (
          <BrushButton
            label="Timer starten"
            note={`${seconds} Sekunden`}
            inviting
            style={shared.main}
            onPress={() => setEndsAt(Date.now() + seconds * 1000)}
          />
        )}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  result: { minHeight: 62, textAlignVertical: 'center', marginTop: 8, paddingTop: 14 },
  reelWindow: {
    position: 'absolute',
    left: SLOT.width * 0.168,
    width: SLOT.width * 0.516,
    top: SLOT.height * 0.275,
    height: SLOT.height * 0.515,
    overflow: 'hidden',
    backgroundColor: colors.foam,
  },
  reelCell: { height: CELL, alignItems: 'center', justifyContent: 'center' },
  coinRoom: { height: 170, justifyContent: 'flex-end' },
  coin: { position: 'absolute', width: 120, height: 120 },
  dieRoom: { height: 130 },
  rollOff: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, paddingVertical: 8 },
  roller: { alignItems: 'center', gap: 5, minWidth: 70 },
  crowded: { width: '21%', minWidth: 0, gap: 1 },
  rollerName: { flexDirection: 'row', alignItems: 'center', gap: 5, maxWidth: 100 },
  seconds: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
});
