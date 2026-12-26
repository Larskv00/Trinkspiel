import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMemo, useState } from 'react';
import { Animated, Image, PanResponder, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { RootStackParamList } from '../../App';
import BrushButton from '../components/BrushButton';
import StringLights from '../components/StringLights';
import TableTop from '../components/TableTop';
import TopBar, { RoundButton } from '../components/TopBar';
import Txt from '../components/Txt';
import { gameModes, type GameMode } from '../data/gameModes';
import { art, icons } from '../theme/art';
import { buzz } from '../theme/motion';
import { colors, MAX_WIDTH } from '../theme/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'GameMode'>;

const STRENGTH = [1, 2, 3, 4, 5];
const wrap = (index: number) => (index + gameModes.length) % gameModes.length;

/** A pile of Polaroids, one per mode. Swipe or use the arrows to leaf through it. */
export default function GameModeScreen({ navigation }: Props) {
  const window = useWindowDimensions();
  // Index and position change together, so the next picture never jumps.
  const [{ index, x }, setPage] = useState(() => ({ index: 0, x: new Animated.Value(0) }));
  const width = Math.min(window.width, MAX_WIDTH);
  const photo = Math.min(width * 0.68, window.height * 0.38);

  const leaf = (direction: 1 | -1, velocity = 0) => {
    buzz();
    Animated.spring(x, {
      toValue: -direction * width,
      velocity,
      speed: 16,
      bounciness: 0,
      overshootClamping: true,
      restDisplacementThreshold: 4,
      restSpeedThreshold: 40,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) setPage({ index: wrap(index + direction), x: new Animated.Value(0) });
    });
  };

  const swipe = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, { dx, dy }) => Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy),
        onPanResponderMove: (_, { dx }) => x.setValue(Math.max(-width, Math.min(width, dx))),
        onPanResponderRelease: (_, { dx, vx }) => {
          const flung = Math.abs(vx) > 0.5 && Math.abs(dx) > 24 && dx * vx > 0;
          if (Math.abs(dx) > width * 0.22 || flung) leaf(dx < 0 ? 1 : -1, vx);
          else Animated.spring(x, { toValue: 0, useNativeDriver: true }).start();
        },
        onPanResponderTerminate: () => Animated.spring(x, { toValue: 0, useNativeDriver: true }).start(),
      }),
    // A new page brings its own position.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [x, width],
  );

  /** Where a picture lies when the finger is far left, at rest and far right. */
  const between = (left: Place, rest: Place, right: Place) => {
    const range = { inputRange: [-width, 0, width] };
    return {
      transform: [
        { translateX: x.interpolate({ ...range, outputRange: [left.x, rest.x, right.x] }) },
        { translateY: x.interpolate({ ...range, outputRange: [left.y, rest.y, right.y] }) },
        { rotate: x.interpolate({ ...range, outputRange: [left.r, rest.r, right.r].map((r) => `${r}deg`) }) },
        { scale: x.interpolate({ ...range, outputRange: [left.s, rest.s, right.s] }) },
      ],
    };
  };
  const top: Place = { x: 0, y: 0, r: -2, s: 1 };
  const second: Place = { x: 10, y: 12, r: 5, s: 0.96 };
  const third: Place = { x: -12, y: 18, r: -7, s: 0.93 };
  const away: Place = { x: -width * 1.3, y: 30, r: -22, s: 1 };

  const mode = gameModes[index];
  return (
    <TableTop>
      <SafeAreaView style={styles.screen}>
        <View style={styles.lights}>
          <StringLights />
        </View>
        <TopBar onBack={() => navigation.goBack()} />

        <View style={styles.pile} {...swipe.panHandlers}>
          <Polaroid
            key={gameModes[wrap(index + 2)].id}
            mode={gameModes[wrap(index + 2)]}
            photo={photo}
            style={between(second, third, third)}
          />
          <Polaroid
            key={gameModes[wrap(index + 1)].id}
            mode={gameModes[wrap(index + 1)]}
            photo={photo}
            style={between(top, second, third)}
          />
          <Polaroid key={mode.id} mode={mode} photo={photo} style={between(away, top, second)} />
          <Polaroid
            key={gameModes[wrap(index - 1)].id}
            mode={gameModes[wrap(index - 1)]}
            photo={photo}
            style={between(away, away, top)}
          />
        </View>

        <View style={styles.pager}>
          <RoundButton icon="back" label="Vorheriger Modus" onPress={() => leaf(-1)} />
          <View style={styles.dots}>
            {gameModes.map(({ id }, i) => (
              <View key={id} style={[styles.dot, i === index && styles.current]} />
            ))}
          </View>
          <View style={styles.next}>
            <RoundButton icon="back" label="Nächster Modus" onPress={() => leaf(1)} />
          </View>
        </View>

        <View style={styles.footer}>
          <BrushButton
            label="Spiel starten"
            big
            style={styles.button}
            onPress={() => navigation.navigate('PlayerSetup', { modeId: mode.id })}
          />
        </View>
      </SafeAreaView>
    </TableTop>
  );
}

type Place = { x: number; y: number; r: number; s: number };

function Polaroid({ mode, photo, style }: { mode: GameMode; photo: number; style: object }) {
  return (
    <Animated.View style={[styles.polaroid, { width: photo + 28 }, style]}>
      <Image
        source={mode.image}
        style={{ width: photo, height: photo, borderRadius: 3 }}
        resizeMode="cover"
        fadeDuration={0}
      />
      <View style={styles.caption}>
        <Txt font="display" size={24} color={colors.ink} center style={styles.title}>
          {mode.title}
        </Txt>
        <Txt size={15} color="#5B4650" center>
          {mode.description}
        </Txt>
        {mode.multiplier !== undefined && (
          <View style={styles.strength} accessible accessibilityLabel={`Stärke ${mode.multiplier} von 5`}>
            {STRENGTH.map((step) => (
              <Image
                key={step}
                source={icons.beer}
                style={[styles.mug, step > mode.multiplier! && styles.off]}
                resizeMode="contain"
                fadeDuration={0}
              />
            ))}
          </View>
        )}
      </View>
      <Image source={art.tape} style={styles.tape} resizeMode="stretch" fadeDuration={0} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  lights: { position: 'absolute', top: 0, left: 0, right: 0 },
  pile: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  polaroid: {
    position: 'absolute',
    padding: 14,
    paddingBottom: 12,
    borderRadius: 6,
    backgroundColor: '#FBF6EC',
    boxShadow: '0 8px 18px rgba(0,0,0,0.5)',
  },
  caption: { minHeight: 122, alignItems: 'center', justifyContent: 'center', gap: 3, paddingTop: 8 },
  title: { lineHeight: 29 },
  strength: { flexDirection: 'row', gap: 4, marginTop: 5 },
  mug: { width: 25, height: 25 },
  off: { opacity: 0.2, tintColor: '#5B4650' },
  tape: { position: 'absolute', top: -14, alignSelf: 'center', width: 112, height: 33 },
  pager: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 22, paddingBottom: 12 },
  dots: { flexDirection: 'row', gap: 8 },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: 'rgba(255,241,214,0.35)' },
  current: { backgroundColor: colors.amber, transform: [{ scale: 1.35 }] },
  next: { transform: [{ rotate: '180deg' }] },
  footer: { alignItems: 'center', paddingBottom: 14 },
  button: { minWidth: 270 },
});
