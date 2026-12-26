import { useEffect } from 'react';
import { Animated, Easing, Image, StyleSheet, View } from 'react-native';
import { art } from '../theme/art';
import { useLoop, useReducedMotion, useValue } from '../theme/motion';
import { colors } from '../theme/theme';
import Tap from './Tap';
import Txt from './Txt';

type Props = { clue: string; revealed: boolean; size: number; onReveal: () => void };

/** A bottle cap with a question mark. Turned over, it shows what the challenge is about. */
export default function ClueCap({ clue, revealed, size, onReveal }: Props) {
  const flip = useValue(0);
  const still = useReducedMotion();
  const wiggle = useLoop(420, { yoyo: true });

  useEffect(() => {
    Animated.timing(flip, {
      toValue: revealed ? 1 : 0,
      duration: still ? 1 : 520,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [flip, revealed, still]);

  const longest = Math.max(...clue.split(/\s+/).map((word) => word.length));
  const letters = Math.min(size * 0.42, (size * 0.62) / (0.56 * longest));
  const side = (from: string, to: string) => ({
    transform: [{ perspective: 700 }, { rotateX: flip.interpolate({ inputRange: [0, 1], outputRange: [from, to] }) }],
  });
  const HALF = 0.5;

  return (
    <Tap onPress={onReveal} disabled={revealed} accessibilityLabel={revealed ? clue : 'Aufdecken'} style={{ alignSelf: 'center' }}>
      <Animated.View
        style={{
          width: size,
          height: size,
          transform: [
            { translateY: flip.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, -size * 0.35, 0] }) },
            {
              rotate: revealed ? '0deg' : wiggle.interpolate({ inputRange: [0, 1], outputRange: ['-3deg', '3deg'] }),
            },
          ],
        }}
      >
        <Animated.View
          style={[
            styles.side,
            side('0deg', '-180deg'),
            { opacity: flip.interpolate({ inputRange: [0, HALF, HALF + 0.001, 1], outputRange: [1, 1, 0, 0] }) },
          ]}
        >
          <Image source={art.capMystery} style={{ width: size, height: size }} fadeDuration={0} />
        </Animated.View>
        <Animated.View
          style={[
            styles.side,
            side('180deg', '0deg'),
            { opacity: flip.interpolate({ inputRange: [0, HALF, HALF + 0.001, 1], outputRange: [0, 0, 1, 1] }) },
          ]}
        >
          <Image source={art.capInside} style={[styles.side, { width: size, height: size }]} fadeDuration={0} />
          <View style={[styles.clue, { paddingHorizontal: size * 0.17 }]}>
            <Txt font={clue.length <= 2 ? 'display' : 'bold'} size={letters} center color={colors.darkRed}>
              {clue}
            </Txt>
          </View>
        </Animated.View>
      </Animated.View>
    </Tap>
  );
}

const styles = StyleSheet.create({
  side: { ...StyleSheet.absoluteFillObject },
  clue: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
