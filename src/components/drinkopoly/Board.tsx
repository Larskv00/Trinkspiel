import { useEffect, useRef } from 'react';
import { Animated, Easing, Image, Pressable, StyleSheet, View } from 'react-native';
import { fields } from '../../drinkopoly/fields';
import type { Pawn } from '../../drinkopoly/types';
import { art, fieldIcons, titles } from '../../theme/art';
import { fieldColor } from '../../theme/cardLooks';
import { useLoop, useReducedMotion, useValue } from '../../theme/motion';
import { colors } from '../../theme/theme';
import Cap from '../Cap';
import Txt from '../Txt';

type Props = {
  /** Side length on screen when the whole board is in view. */
  size: number;
  pawns: Pawn[];
  activeName: string;
  /** Field the camera looks at; null shows the whole board. */
  focus: number | null;
  /** Field that just opened, gets a glowing frame. */
  landed: number | null;
  onFieldPress: (index: number) => void;
};

/**
 * The board is laid out at twice its visible size and shown at half scale, so
 * pictures stay sharp when the camera moves in.
 */
const ZOOM = 2;
const CORNER = 0.142;

type Rect = { x: number; y: number; width: number; height: number };

/** Place of a field as parts of the board, counter-clockwise from the bottom right corner. */
function placeOf(index: number): Rect {
  const run = 1 - 2 * CORNER;
  const far = 1 - CORNER;
  if (index === 0) return { x: far, y: far, width: CORNER, height: CORNER };
  if (index < 11) return { x: far - (index * run) / 10, y: far, width: run / 10, height: CORNER };
  if (index === 11) return { x: 0, y: far, width: CORNER, height: CORNER };
  if (index < 21) return { x: 0, y: far - ((index - 11) * run) / 9, width: CORNER, height: run / 9 };
  if (index === 21) return { x: 0, y: 0, width: CORNER, height: CORNER };
  if (index < 31) return { x: CORNER + ((index - 22) * run) / 9, y: 0, width: run / 9, height: CORNER };
  if (index === 31) return { x: far, y: 0, width: CORNER, height: CORNER };
  return { x: far, y: CORNER + ((index - 32) * run) / 10, width: CORNER, height: run / 10 };
}

const PLACES = fields.map((field) => placeOf(field.index));
const centerOf = (index: number, side: number) => {
  const { x, y, width, height } = PLACES[index];
  return { x: (x + width / 2) * side, y: (y + height / 2) * side };
};

const LEGEND = [
  { icon: 'bar', text: 'THEKE – alle trinken' },
  { icon: 'dancer', text: 'STRIPTEASE – 2 Kurze oder ausziehen' },
  { icon: 'sleep', text: 'AUSNÜCHTERUNG – 1 Runde aussetzen' },
] as const;

export default function Board({ size, pawns, activeName, focus, landed, onFieldPress }: Props) {
  const side = size * ZOOM;
  const camera = useCamera(focus, side);

  return (
    <View style={{ width: size, height: size }}>
      <Animated.View
        style={[
          styles.world,
          { width: side, height: side, left: (size - side) / 2, top: (size - side) / 2 },
          { transform: [{ translateX: camera.x }, { translateY: camera.y }, { scale: camera.scale }] },
        ]}
      >
        <View style={styles.frame} />
        <View style={styles.felt}>
          <Image source={art.rays} style={{ width: side, height: side, opacity: 0.55 }} fadeDuration={0} />
        </View>
        <Middle side={side} />
        {fields.map((field) => {
          const { x, y, width, height } = PLACES[field.index];
          const icon = Math.min(width, height) * side * 0.8;
          return (
            <Pressable
              key={field.index}
              onPress={() => onFieldPress(field.index)}
              accessibilityLabel={`Feld ${field.index}: ${field.title}`}
              style={[
                styles.field,
                {
                  left: x * side,
                  top: y * side,
                  width: width * side,
                  height: height * side,
                  backgroundColor: fieldColor(field),
                },
              ]}
            >
              <View style={styles.shine} />
              <Image source={fieldIcons[field.icon]} style={{ width: icon, height: icon }} fadeDuration={0} />
            </Pressable>
          );
        })}
        {landed !== null && <Frame rect={PLACES[landed]} side={side} />}
        {pawns.map((pawn, i) => {
          const together = pawns.filter((other) => other.position === pawn.position);
          return (
            <Piece
              key={pawn.name}
              pawn={pawn}
              index={i}
              side={side}
              place={together.indexOf(pawn)}
              of={together.length}
              active={pawn.name === activeName}
            />
          );
        })}
      </Animated.View>
    </View>
  );
}

/** Follows the pawn and moves in on the field it lands on. */
function useCamera(focus: number | null, side: number) {
  const x = useValue(0);
  const y = useValue(0);
  const scale = useValue(1 / ZOOM);
  const still = useReducedMotion();

  useEffect(() => {
    const zoom = focus === null ? 1 / ZOOM : 1.05;
    const center = focus === null ? { x: side / 2, y: side / 2 } : centerOf(focus, side);
    const to = (value: Animated.Value, toValue: number) =>
      still
        ? Animated.timing(value, { toValue, duration: 1, useNativeDriver: true })
        : Animated.spring(value, { toValue, tension: 34, friction: 11, useNativeDriver: true });
    Animated.parallel([
      to(x, (side / 2 - center.x) * zoom),
      to(y, (side / 2 - center.y) * zoom),
      to(scale, zoom),
    ]).start();
  }, [focus, side, still, x, y, scale]);

  return { x, y, scale };
}

function Middle({ side }: { side: number }) {
  return (
    <View style={[styles.middle, { left: side * CORNER, top: side * CORNER, right: side * CORNER, bottom: side * CORNER }]}>
      <Image source={titles.drinkopoly} style={{ width: side * 0.7, height: side * 0.17 }} resizeMode="contain" fadeDuration={0} />
      <View style={{ gap: side * 0.012 }}>
        {LEGEND.map(({ icon, text }) => (
          <View key={icon} style={[styles.legend, { gap: side * 0.016 }]}>
            <Image source={fieldIcons[icon]} style={{ width: side * 0.066, height: side * 0.066 }} fadeDuration={0} />
            <Txt font="bold" size={side * 0.029} maxFontSizeMultiplier={1} style={{ flexShrink: 1 }}>
              {text}
            </Txt>
          </View>
        ))}
      </View>
    </View>
  );
}

/** Blinking frame around the field that is played. */
function Frame({ rect, side }: { rect: Rect; side: number }) {
  const pulse = useLoop(420, { yoyo: true });
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.landed,
        {
          left: rect.x * side - 6,
          top: rect.y * side - 6,
          width: rect.width * side + 12,
          height: rect.height * side + 12,
          opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.65, 1] }),
        },
      ]}
    />
  );
}

type PieceProps = { pawn: Pawn; index: number; side: number; place: number; of: number; active: boolean };

/** A player's cap on the board. Hops when the field changes and shares the field with others. */
function Piece({ pawn, index, side, place, of, active }: PieceProps) {
  const size = side * (of > 6 ? 0.052 : of > 2 ? 0.062 : 0.074);
  const center = centerOf(pawn.position, side);
  const angle = (place / of) * 2 * Math.PI - Math.PI / 2;
  const apart = of === 1 ? 0 : side * (of > 6 ? 0.046 : of > 2 ? 0.036 : 0.026);
  const target = {
    x: center.x + Math.cos(angle) * apart - size / 2,
    y: center.y + Math.sin(angle) * apart - size / 2,
  };

  const x = useValue(target.x);
  const y = useValue(target.y);
  const hop = useValue(0);
  const bounce = useLoop(520, { yoyo: true });
  const position = useRef(pawn.position);

  useEffect(() => {
    const steps = Math.abs(pawn.position - position.current);
    position.current = pawn.position;
    const duration = steps === 0 ? 200 : steps === 1 ? 230 : 620;
    const move = (value: Animated.Value, toValue: number) =>
      Animated.timing(value, { toValue, duration, easing: Easing.inOut(Easing.quad), useNativeDriver: true });
    Animated.parallel([
      move(x, target.x),
      move(y, target.y),
      ...(steps === 0
        ? []
        : [
            Animated.sequence([
              Animated.timing(hop, { toValue: 1, duration: duration / 2, easing: Easing.out(Easing.quad), useNativeDriver: true }),
              Animated.timing(hop, { toValue: 0, duration: duration / 2, easing: Easing.in(Easing.quad), useNativeDriver: true }),
            ]),
          ]),
    ]).start();
  }, [pawn.position, target.x, target.y, x, y, hop]);

  const idle = bounce.interpolate({ inputRange: [0, 1], outputRange: [0, active ? -size * 0.12 : 0] });
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        zIndex: active ? 20 : 10,
        transform: [
          { translateX: x },
          { translateY: Animated.add(y, Animated.add(idle, Animated.multiply(hop, -size * 0.55))) },
          { scale: Animated.add(active ? 1.18 : 1, Animated.multiply(hop, 0.35)) },
        ],
      }}
    >
      {active && <Image source={art.glow} style={[styles.halo, { width: size * 2, height: size * 2, left: -size / 2, top: -size / 2 }]} />}
      <Cap name={pawn.name} index={index} size={size} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  world: { position: 'absolute' },
  frame: {
    position: 'absolute',
    left: -16,
    top: -16,
    right: -16,
    bottom: -16,
    borderRadius: 30,
    backgroundColor: colors.cream,
    borderWidth: 7,
    borderColor: colors.ink,
    boxShadow: '0 18px 40px rgba(0,0,0,0.6)',
  },
  felt: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#0F5C4A',
    overflow: 'hidden',
  },
  middle: { position: 'absolute', alignItems: 'center', justifyContent: 'center', gap: 10, padding: 12 },
  legend: { flexDirection: 'row', alignItems: 'center' },
  field: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.ink,
    overflow: 'hidden',
  },
  shine: { position: 'absolute', left: 4, right: 4, top: 4, height: '34%', borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.16)' },
  landed: {
    position: 'absolute',
    borderWidth: 8,
    borderColor: colors.amberLight,
    borderRadius: 12,
    boxShadow: '0 0 30px rgba(255,200,80,0.95)',
  },
  halo: { position: 'absolute', tintColor: colors.amberLight, opacity: 0.85 },
});
