import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useReducedMotion, useValue } from '../theme/motion';
import { colors } from '../theme/theme';

const PAINT = [colors.amber, colors.amberLight, colors.pink, colors.teal, '#9B6BFF', colors.foam];

type Piece = { x: number; size: number; color: string; round: boolean; delay: number; sway: number; spin: number };

const makePiece = (_: unknown, i: number): Piece => ({
  x: Math.random(),
  size: 7 + Math.random() * 8,
  color: PAINT[i % PAINT.length],
  round: i % 4 === 0,
  delay: Math.random() * 0.35,
  sway: (Math.random() - 0.5) * 130,
  spin: (Math.random() < 0.5 ? -1 : 1) * (300 + Math.random() * 700),
});

/** One shower of paper from above. */
export default function Confetti({ count = 34, duration = 2600 }: { count?: number; duration?: number }) {
  const { width, height } = useWindowDimensions();
  const [pieces] = useState(() => Array.from({ length: count }, makePiece));
  const still = useReducedMotion();
  const t = useValue(0);

  useEffect(() => {
    const fall = Animated.timing(t, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: true });
    fall.start();
    return () => fall.stop();
  }, [t, duration]);

  if (still) return null;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {pieces.map(({ x, size, color, round, delay, sway, spin }, i) => {
        const range = [delay, delay + 0.2, delay + 0.42, 0.65 + delay];
        return (
          <Animated.View
            key={i}
            style={{
              position: 'absolute',
              left: x * width,
              top: -20,
              width: size,
              height: round ? size : size * 1.7,
              borderRadius: round ? size : 2,
              backgroundColor: color,
              transform: [
                { translateY: t.interpolate({ inputRange: range, outputRange: [0, height * 0.28, height * 0.62, height + 40], extrapolate: 'clamp' }) },
                { translateX: t.interpolate({ inputRange: range, outputRange: [0, sway, -sway * 0.5, sway * 0.6], extrapolate: 'clamp' }) },
                { rotate: t.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${spin}deg`] }) },
              ],
            }}
          />
        );
      })}
    </View>
  );
}
