import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useReducedMotion, useValue } from '../theme/motion';
import { CardBack } from './PlayingCard';

type Props<T> = {
  /** A new key deals a new card. */
  cardKey: string;
  /** Null clears the table. */
  value: T | null;
  /** Going back: the card returns from the discard pile. */
  backwards?: boolean;
  render: (value: T) => ReactNode;
};

/** Deals the next card from the pile and sweeps the old one off the table. */
export default function CardStage<T>({ cardKey, value, backwards = false, render }: Props<T>) {
  const [shown, setShown] = useState<{ key: string; value: T | null }>({ key: cardKey, value });
  const [leaving, setLeaving] = useState<{ key: string; value: T | null } | null>(null);
  if (shown.key !== cardKey) {
    setLeaving(shown);
    setShown({ key: cardKey, value });
  } else if (shown.value !== value) {
    setShown({ key: cardKey, value });
  }

  return (
    <View style={styles.stage}>
      {shown.value !== null && (
        <DealtCard key={shown.key} backwards={backwards}>
          {render(shown.value)}
        </DealtCard>
      )}
      {leaving && leaving.value !== null && leaving.key !== shown.key && (
        <SweptCard key={leaving.key} backwards={backwards} onGone={() => setLeaving(null)}>
          {render(leaving.value)}
        </SweptCard>
      )}
    </View>
  );
}

function DealtCard({ backwards, children }: { backwards: boolean; children: ReactNode }) {
  const { width, height } = useWindowDimensions();
  const still = useReducedMotion();
  const t = useValue(0);
  // Where the card comes from is settled when it is dealt.
  const [fromPile] = useState(!backwards);

  useEffect(() => {
    Animated.timing(t, {
      toValue: 1,
      duration: still ? 1 : fromPile ? 640 : 360,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [t, still, fromPile]);

  const flight = {
    transform: [
      { translateX: t.interpolate({ inputRange: [0, 0.7, 1], outputRange: [fromPile ? width * 0.5 : -width, 0, 0] }) },
      { translateY: t.interpolate({ inputRange: [0, 0.7, 1], outputRange: [fromPile ? -height * 0.8 : 0, 0, 0] }) },
      { rotate: t.interpolate({ inputRange: [0, 0.7, 1], outputRange: [fromPile ? '38deg' : '-24deg', '2deg', '0deg'] }) },
    ],
  };
  if (!fromPile) return <Animated.View style={[styles.stage, flight]}>{children}</Animated.View>;

  // The turn happens while the card lands. The faces swap when it stands on edge.
  const turn = (from: string, to: string) => ({
    transform: [
      { perspective: 1400 },
      { rotateY: t.interpolate({ inputRange: [0, 0.6, 1], outputRange: [from, from, to] }) },
    ],
  });
  const EDGE = 0.8;
  return (
    <Animated.View style={[styles.stage, flight]}>
      <Animated.View
        style={[
          styles.face,
          turn('180deg', '0deg'),
          { opacity: t.interpolate({ inputRange: [0, EDGE, EDGE + 0.001, 1], outputRange: [0, 0, 1, 1] }) },
        ]}
      >
        {children}
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.face,
          turn('0deg', '-180deg'),
          { opacity: t.interpolate({ inputRange: [0, EDGE, EDGE + 0.001, 1], outputRange: [1, 1, 0, 0] }) },
        ]}
      >
        <CardBack />
      </Animated.View>
    </Animated.View>
  );
}

function SweptCard({ backwards, onGone, children }: { backwards: boolean; onGone: () => void; children: ReactNode }) {
  const { width, height } = useWindowDimensions();
  const still = useReducedMotion();
  const t = useValue(0);
  const [toPile] = useState(backwards);

  useEffect(() => {
    Animated.timing(t, {
      toValue: 1,
      duration: still ? 1 : 340,
      easing: Easing.in(Easing.quad),
      useNativeDriver: true,
    }).start(({ finished }) => finished && onGone());
    // Runs once per card; the callback of the first render does the job.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.face,
        {
          transform: [
            { translateX: t.interpolate({ inputRange: [0, 1], outputRange: [0, toPile ? width * 0.6 : -width * 1.35] }) },
            { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, toPile ? -height : 60] }) },
            { rotate: t.interpolate({ inputRange: [0, 1], outputRange: ['0deg', toPile ? '30deg' : '-26deg'] }) },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  stage: { flex: 1 },
  face: { ...StyleSheet.absoluteFillObject },
});
