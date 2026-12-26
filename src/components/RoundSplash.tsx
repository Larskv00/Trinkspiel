import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Round } from '../game/GameContext';
import type { Counted, Tally } from '../play/types';
import { art, icons, titles } from '../theme/art';
import { buzz, useLoop, useSettled, useValue } from '../theme/motion';
import { colors } from '../theme/theme';
import Cap from './Cap';
import Confetti from './Confetti';
import Outlined from './Outlined';
import Txt from './Txt';

type Props = { round: Round | null; everyone: string[] };

/** After every task a wave of beer rolls in and shows who drinks what. */
export default function RoundSplash({ round, everyone }: Props) {
  const [gone, setGone] = useState(0);
  const onGone = useCallback(() => setGone(round?.id ?? 0), [round?.id]);
  if (!round || round.id === gone) return null;
  return <Wave key={round.id} counted={round.counted} everyone={everyone} onGone={onGone} />;
}

type Line = { key: string; players: string[]; name: string; drink: Tally; notes: string[] };

function toLines(counted: Counted[], everyone: string[]): Line[] {
  const [first] = counted;
  const same = counted.every(
    ({ drink, notes }) =>
      notes.length === 0 &&
      drink.sips === first.drink.sips &&
      drink.shots === first.drink.shots &&
      drink.ex === first.drink.ex,
  );
  if (same && counted.length === everyone.length && counted.length > 2) {
    return [{ key: 'all', players: [], name: 'Alle', drink: first.drink, notes: [] }];
  }
  return counted.map(({ player, drink, notes }) => ({
    key: player,
    players: [player],
    name: player,
    drink,
    notes,
  }));
}

function Wave({ counted, everyone, onGone }: { counted: Counted[]; everyone: string[]; onGone: () => void }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const lines = toLines(counted, everyone);
  const total = counted.reduce(
    (sum, { drink }) => ({ ex: sum.ex + drink.ex, shots: sum.shots + drink.shots }),
    { ex: 0, shots: 0 },
  );
  const special = total.ex > 0 ? 'ex' : total.shots > 0 ? 'shot' : null;
  const narrow = lines.length > 5;
  const rows = narrow ? Math.ceil(lines.length / 2) : lines.length;

  const rise = useValue(0);
  const drift = useLoop(3400);
  const swell = useLoop(1100, { yoyo: true });
  const leaving = useRef(false);
  const settled = useSettled('wave');

  const leave = useCallback(() => {
    if (leaving.current) return;
    leaving.current = true;
    Animated.timing(rise, {
      toValue: 0,
      duration: 280,
      easing: Easing.in(Easing.quad),
      useNativeDriver: true,
    }).start(onGone);
  }, [rise, onGone]);

  useEffect(() => {
    buzz(special === 'ex' ? [0, 30, 60, 30, 60, 220] : special === 'shot' ? [0, 40, 70, 110] : 30);
    Animated.spring(rise, { toValue: 1, speed: 9, bounciness: 7, useNativeDriver: true }).start();
    const timer = setTimeout(leave, 1250 + 220 * Math.min(rows, 5) + (special ? 1100 : 0));
    return () => clearTimeout(timer);
    // One wave per round, nothing here changes while it is on screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tile = Math.max(width, 460);
  const crest = tile / 3;
  const content = rows * (narrow ? 48 : 70) + 26 + insets.bottom;
  const depth = Math.min(height * 0.62, content);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {special && (
        <>
          <Animated.View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, styles.shade, { opacity: rise }]}
          />
          {special === 'ex' && <Confetti />}
          <Emptied kind={special} bottom={depth + crest * 0.5} />
        </>
      )}
      <Animated.View
        style={[
          styles.wave,
          {
            height: depth + crest,
            transform: [
              { translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [depth + crest + 40, 0] }) },
            ],
          },
        ]}
      >
        <Animated.Image
          source={art.waveBack}
          fadeDuration={0}
          style={{
            position: 'absolute',
            top: -crest * 0.14,
            width: tile * 2,
            height: crest,
            transform: [
              { translateX: drift.interpolate({ inputRange: [0, 1], outputRange: [-tile * 0.9, 0] }) },
              { translateY: swell.interpolate({ inputRange: [0, 1], outputRange: [0, 9] }) },
            ],
          }}
        />
        <Animated.Image
          source={art.waveFront}
          fadeDuration={0}
          style={{
            position: 'absolute',
            top: 0,
            width: tile * 2,
            height: crest,
            transform: [{ translateX: drift.interpolate({ inputRange: [0, 1], outputRange: [0, -tile] }) }],
          }}
        />
        {/* Reaches below the screen, because the wave overshoots when it rolls in. */}
        <View style={[styles.beer, { top: crest - 1, bottom: -60 }]} />
        <Pressable
          onPress={() => settled && leave()}
          style={StyleSheet.absoluteFill}
          accessibilityLabel="Weiter"
        >
          <View style={[styles.lines, { top: crest * 0.62, bottom: insets.bottom + 8 }]}>
            {lines.map((line, i) => (
              <SplashLine key={line.key} line={line} everyone={everyone} order={i} narrow={narrow} />
            ))}
          </View>
        </Pressable>
      </Animated.View>
    </View>
  );
}

function SplashLine({
  line,
  everyone,
  order,
  narrow,
}: {
  line: Line;
  everyone: string[];
  order: number;
  narrow: boolean;
}) {
  const appear = useValue(0);
  useEffect(() => {
    Animated.spring(appear, {
      toValue: 1,
      delay: 170 + 70 * order,
      speed: 13,
      bounciness: 13,
      useNativeDriver: true,
    }).start();
  }, [appear, order]);
  const { sips, shots, ex } = line.drink;
  const big = narrow ? 25 : 40;

  return (
    <Animated.View style={[styles.line, narrow && styles.half, { transform: [{ scale: appear }] }]}>
      {line.players.map((player) => (
        <Cap key={player} name={player} index={everyone.indexOf(player)} size={narrow ? 36 : 54} />
      ))}
      <View style={styles.name}>
        <Txt font="bold" size={narrow ? 17 : 26} color={colors.ink} numberOfLines={1}>
          {line.name}
        </Txt>
        {line.notes.length > 0 && (
          <Txt size={13} color={colors.ink} numberOfLines={1} style={{ marginTop: -4 }}>
            {line.notes.join(', ')}
          </Txt>
        )}
      </View>
      {ex > 0 && <Amount icon="ex" value={ex} size={big} />}
      {shots > 0 && <Amount icon="shot" value={shots} size={big} />}
      {(sips > 0 || (ex === 0 && shots === 0)) && <Amount icon="beer" value={sips} size={big} />}
    </Animated.View>
  );
}

function Amount({ icon, value, size }: { icon: 'beer' | 'ex' | 'shot'; value: number; size: number }) {
  return (
    <View style={styles.amount}>
      <Outlined size={size}>{value > 0 ? `+${value}` : '0'}</Outlined>
      <Image
        source={icons[icon]}
        style={{ width: size * 1.15, height: size * 1.15 }}
        resizeMode="contain"
        fadeDuration={0}
      />
    </View>
  );
}

const STAGES = {
  ex: { full: art.mugFull, empty: art.mugEmpty, title: titles.ex, width: 200, height: 223, end: '-180deg' },
  shot: {
    full: art.shotFull,
    empty: art.shotEmpty,
    title: titles.shot,
    width: 160,
    height: 184,
    end: '0deg',
  },
};

const TITLE = { width: 340, height: 80 };

/** Down it: the glass tips over, runs empty and hits the table. */
function Emptied({ kind, bottom }: { kind: 'ex' | 'shot'; bottom: number }) {
  const { full, empty, title, end, ...glass } = STAGES[kind];
  const screen = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const room = screen.height - bottom - insets.top - 12;
  const fit = Math.min(1, room / (TITLE.height + glass.height));
  const width = glass.width * fit;
  const height = glass.height * fit;
  const t = useValue(0);
  useEffect(() => {
    Animated.timing(t, { toValue: 1, duration: 1500, easing: Easing.linear, useNativeDriver: true }).start();
  }, [t]);

  const tilt = t.interpolate({
    inputRange: [0, 0.14, 0.3, 0.38, 0.46, 0.54, 0.62, 0.8, 1],
    outputRange: ['0deg', '0deg', '-72deg', '-82deg', '-74deg', '-84deg', '-78deg', end, end],
  });
  const drop = t.interpolate({
    inputRange: [0, 0.62, 0.72, 0.82, 0.87, 0.92, 1],
    outputRange: [0, 0, -46, 0, -7, 0, 0],
  });

  return (
    <View style={[styles.emptied, { bottom }]} pointerEvents="none">
      <Animated.Image
        source={title}
        resizeMode="contain"
        fadeDuration={0}
        style={{
          width: TITLE.width * fit,
          height: TITLE.height * fit,
          transform: [
            {
              scale: t.interpolate({
                inputRange: [0, 0.1, 0.16, 1],
                outputRange: [0, 1.25, 1, 1.05],
                extrapolate: 'clamp',
              }),
            },
          ],
        }}
      />
      <Animated.View
        style={{
          width,
          height,
          transform: [
            { translateY: drop },
            { scale: t.interpolate({ inputRange: [0, 0.1, 0.15, 1], outputRange: [0, 1.12, 1, 1] }) },
            { rotate: tilt },
          ],
        }}
      >
        <Image source={empty} style={{ position: 'absolute', width, height }} fadeDuration={0} />
        <Animated.Image
          source={full}
          fadeDuration={0}
          style={{
            position: 'absolute',
            width,
            height,
            opacity: t.interpolate({ inputRange: [0, 0.34, 0.58, 1], outputRange: [1, 1, 0, 0] }),
          }}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  shade: { backgroundColor: 'rgba(20,8,14,0.62)' },
  wave: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  beer: { position: 'absolute', left: 0, right: 0, backgroundColor: colors.amber },
  lines: {
    position: 'absolute',
    left: 12,
    right: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignContent: 'center',
    justifyContent: 'center',
    columnGap: 8,
  },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    height: 70,
    minWidth: '100%',
    justifyContent: 'center',
  },
  half: { minWidth: '48%', width: '48%', height: 48, gap: 5 },
  name: { flexShrink: 1 },
  amount: { flexDirection: 'row', alignItems: 'center' },
  emptied: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
});
