import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import { Animated, Image, StyleSheet, View, useWindowDimensions, type ImageSourcePropType } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RootStackParamList } from '../../App';
import BrushButton from '../components/BrushButton';
import { art, scenes } from '../theme/art';
import { useEntrance, useLoop } from '../theme/motion';
import { colors } from '../theme/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Start'>;

const PICTURE = { source: require('../../assets/App-Hintergrund.png'), width: 863, height: 1822 };

export default function StartScreen({ navigation }: Props) {
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // Fills the screen but keeps the top edge, so the lettering is never cut off.
  // In a wide browser window the picture stays upright in the middle.
  const width = Math.min(window.width, window.height * 0.75);
  const scale = Math.max(width / PICTURE.width, window.height / PICTURE.height);
  const picture = { width: PICTURE.width * scale, height: PICTURE.height * scale };
  const spot = (x: number, y: number, width: number, height = width) => ({
    position: 'absolute' as const,
    left: x * scale,
    top: y * scale,
    width: width * scale,
    height: height * scale,
  });

  return (
    <View style={styles.screen}>
      <View style={[styles.picture, picture, { left: (window.width - picture.width) / 2 }]}>
        <Image source={PICTURE.source} style={picture} fadeDuration={0} />

        <Glow style={spot(590, 230, 380)} color={colors.pink} strength={0.42} speed={1300} />
        <NeonTube source={require('../../assets/art/start/neon-sign-off.png')} style={spot(682, 322, 180, 192)} />
        <Glow style={spot(34, 1180, 300)} color={colors.violet} strength={0.5} speed={1700} />
        <NeonTube source={require('../../assets/art/start/neon-glasses-off.png')} style={spot(116, 1260, 136, 134)} late />
        <Glow style={spot(-10, 485, 240)} color={colors.amber} strength={0.55} speed={2300} />
        <Glow style={spot(150, 1420, 260)} color={colors.amber} strength={0.35} speed={3100} />

        {STARS.map(([x, y, size, speed]) => (
          <Star key={`${x}-${y}`} style={spot(x, y, size)} speed={speed} />
        ))}
        {SPARKLES.map(([x, y], i) => (
          <Sparkle key={`${x}-${y}`} style={spot(x - 26, y - 26, 52)} delay={900 * i} />
        ))}
        {DUST.map(([x, y, size, speed]) => (
          <Dust key={`${x}-${y}`} style={spot(x, y, size)} rise={260 * scale} speed={speed} />
        ))}
      </View>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 14) + 14 }]}>
        <View style={[styles.fan, { transform: [{ scale: Math.min(1, window.height / 844) }] }]}>
          {HAND.map((card, i) => (
            <MiniCard key={card.scene} {...card} order={i} />
          ))}
        </View>
        <BrushButton label="Spielmodus" big inviting style={styles.button} onPress={() => navigation.navigate('GameMode')} />
      </View>
    </View>
  );
}

const STARS = [
  [84, 300, 7, 900],
  [128, 268, 5, 1400],
  [152, 330, 6, 1100],
  [70, 396, 6, 1600],
  [116, 372, 5, 1250],
  [180, 288, 6, 1900],
  [96, 440, 5, 1000],
] as const;

/** Glints on the lettering: crown, end of a letter, underline. */
const SPARKLES = [
  [309, 92],
  [596, 178],
  [246, 296],
  [628, 292],
] as const;

const DUST = [
  [90, 1050, 16, 9000],
  [260, 900, 12, 11000],
  [430, 760, 14, 8000],
  [610, 1240, 18, 10000],
  [740, 900, 12, 12000],
  [330, 1300, 14, 9500],
  [520, 1450, 18, 10500],
  [160, 700, 10, 12500],
] as const;

const HAND = [
  { scene: 'einzel', color: '#D8451F' },
  { scene: 'event', color: '#6B2BD1' },
  { scene: 'alle', color: '#1F7A3D' },
] as const;

type Spot = { position: 'absolute'; left: number; top: number; width: number; height: number };

function Glow({ style, color, strength, speed }: { style: Spot; color: string; strength: number; speed: number }) {
  const pulse = useLoop(speed, { yoyo: true });
  return (
    <Animated.Image
      source={art.glow}
      fadeDuration={0}
      style={[
        style,
        { tintColor: color, opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [strength * 0.45, strength] }) },
      ]}
    />
  );
}

/** Lies over a neon tube and shows it switched off for a few flickers now and then. */
function NeonTube({ source, style, late }: { source: ImageSourcePropType; style: Spot; late?: boolean }) {
  const t = useLoop(late ? 7300 : 5600, { delay: late ? 2600 : 900 });
  return (
    <Animated.Image
      source={source}
      fadeDuration={0}
      style={[
        style,
        {
          opacity: t.interpolate({
            inputRange: [0, 0.03, 0.035, 0.06, 0.065, 0.09, 0.095, 0.105, 0.11, 0.6, 0.605, 0.625, 0.63, 1],
            outputRange: [0, 0, 1, 1, 0, 0, 0.9, 0.9, 0, 0, 0.8, 0.8, 0, 0],
          }),
        },
      ]}
    />
  );
}

function Star({ style, speed }: { style: Spot; speed: number }) {
  const blink = useLoop(speed, { yoyo: true });
  return <Animated.View style={[style, styles.star, { opacity: blink }]} />;
}

function Sparkle({ style, delay }: { style: Spot; delay: number }) {
  const t = useLoop(4200, { delay });
  const arm = { position: 'absolute' as const, backgroundColor: '#FFFFFF', borderRadius: 4 };
  const { width } = style;
  return (
    <Animated.View
      style={[
        style,
        {
          opacity: t.interpolate({ inputRange: [0, 0.06, 0.16, 1], outputRange: [0, 1, 0, 0] }),
          transform: [
            { scale: t.interpolate({ inputRange: [0, 0.08, 0.16, 1], outputRange: [0.2, 1.1, 0.3, 0.2] }) },
            { rotate: t.interpolate({ inputRange: [0, 0.16, 1], outputRange: ['0deg', '50deg', '50deg'] }) },
          ],
        },
      ]}
    >
      <View style={[arm, { left: 0, right: 0, top: width / 2 - 1.5, height: 3 }]} />
      <View style={[arm, { top: 0, bottom: 0, left: width / 2 - 1.5, width: 3 }]} />
      <Image source={art.glow} style={{ position: 'absolute', width, height: width }} />
    </Animated.View>
  );
}

function Dust({ style, rise, speed }: { style: Spot; rise: number; speed: number }) {
  const t = useLoop(speed);
  const [start] = useState(() => Math.random());
  // Every speck starts somewhere else on its way, otherwise they would rise in rows.
  const at = Animated.modulo(Animated.add(t, start), 1);
  return (
    <Animated.Image
      source={art.glow}
      fadeDuration={0}
      style={[
        style,
        {
          tintColor: '#FFD9A0',
          opacity: at.interpolate({ inputRange: [0, 0.2, 0.8, 1], outputRange: [0, 0.8, 0.5, 0] }),
          transform: [
            { translateY: at.interpolate({ inputRange: [0, 1], outputRange: [0, -rise] }) },
            { translateX: at.interpolate({ inputRange: [0, 0.35, 0.7, 1], outputRange: [0, rise * 0.09, -rise * 0.05, rise * 0.05] }) },
          ],
        },
      ]}
    />
  );
}

/** Three cards from the deck, held up behind the button. */
function MiniCard({ scene, color, order }: { scene: keyof typeof scenes; color: string; order: number }) {
  const enter = useEntrance(null, { delay: 350 + 130 * order, bounciness: 13, speed: 7 });
  const sway = useLoop(1900 + order * 260, { yoyo: true });
  const side = order - 1;
  return (
    <Animated.View
      style={[
        styles.card,
        {
          zIndex: side === 0 ? 1 : 0,
          transform: [
            { translateX: enter.interpolate({ inputRange: [0, 1], outputRange: [0, side * 62] }) },
            { translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [190, Math.abs(side) * 14] }) },
            { rotate: enter.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${side * 15}deg`] }) },
            { translateY: sway.interpolate({ inputRange: [0, 1], outputRange: [0, -7] }) },
          ],
        },
      ]}
    >
      <View style={[styles.cardFace, { backgroundColor: color }]}>
        <Image source={art.rays} style={styles.cardRays} />
        <Image source={scenes[scene]} style={styles.cardScene} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0B0608', overflow: 'hidden' },
  picture: { position: 'absolute', top: 0 },
  star: { backgroundColor: '#FFFFFF', borderRadius: 10 },
  footer: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  button: { minWidth: 260 },
  fan: { height: 96, width: 110, alignItems: 'center', marginBottom: 4, transformOrigin: 'bottom' },
  card: {
    position: 'absolute',
    width: 104,
    height: 146,
    padding: 4,
    borderRadius: 13,
    backgroundColor: colors.cream,
    boxShadow: '0 5px 14px rgba(0,0,0,0.6)',
  },
  cardFace: { flex: 1, borderRadius: 9, overflow: 'hidden', alignItems: 'center' },
  cardRays: { position: 'absolute', width: 260, height: 260, top: -80 },
  cardScene: { width: 126, height: 88, marginTop: 8 },
});
