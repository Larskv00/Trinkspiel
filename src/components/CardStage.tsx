import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, StyleSheet, View, useWindowDimensions, type LayoutChangeEvent } from 'react-native';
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

/** Swept off the table, or back onto the pile. */
type Exit = 'table' | 'pile';

type Shown<T> = { key: string; value: T | null };

/** Deals the next card from the pile and sweeps the old one off the table. */
export default function CardStage<T>({ cardKey, value, backwards = false, render }: Props<T>) {
  const [shown, setShown] = useState<Shown<T>>({ key: cardKey, value });
  const [leaving, setLeaving] = useState<(Shown<T> & { exit: Exit }) | null>(null);
  if (shown.key !== cardKey) {
    setLeaving({ ...shown, exit: backwards ? 'pile' : 'table' });
    setShown({ key: cardKey, value });
  } else if (shown.value !== value) {
    setShown({ key: cardKey, value });
  }

  return (
    <View style={styles.stage}>
      {shown.value !== null && (
        <StageCard key={shown.key} backwards={backwards}>
          {render(shown.value)}
        </StageCard>
      )}
      {leaving && leaving.value !== null && leaving.key !== shown.key && (
        <StageCard key={leaving.key} backwards={backwards} exit={leaving.exit} onGone={() => setLeaving(null)}>
          {render(leaving.value)}
        </StageCard>
      )}
    </View>
  );
}

type StageCardProps = {
  backwards: boolean;
  /** Set once the turn of the card is over. */
  exit?: Exit;
  onGone?: () => void;
  children: ReactNode;
};

/**
 * One card, from the deal until it has left the table. It keeps its height on the way out: the dock below
 * is already busy with the next card, and the text should not jump around because of that.
 */
function StageCard({ backwards, exit, onGone, children }: StageCardProps) {
  const { width, height } = useWindowDimensions();
  const still = useReducedMotion();
  const t = useValue(0);
  const out = useValue(0);
  const [ownHeight, setOwnHeight] = useState(0);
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

  useEffect(() => {
    if (!exit) {
      // Also brings back a card that was on its way out.
      out.setValue(0);
      return;
    }
    Animated.timing(out, {
      toValue: 1,
      duration: still ? 1 : 340,
      easing: Easing.in(Easing.quad),
      useNativeDriver: true,
    }).start(({ finished }) => finished && onGone?.());
    // Runs once per exit; the callback of that render does the job.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exit]);

  const toPile = exit === 'pile';
  const travel = {
    transform: [
      { translateX: out.interpolate({ inputRange: [0, 1], outputRange: [0, toPile ? width * 0.6 : -width * 1.35] }) },
      { translateY: out.interpolate({ inputRange: [0, 1], outputRange: [0, toPile ? -height : 60] }) },
      { rotate: out.interpolate({ inputRange: [0, 1], outputRange: ['0deg', toPile ? '30deg' : '-26deg'] }) },
      { translateX: t.interpolate({ inputRange: [0, 0.7, 1], outputRange: [fromPile ? width * 0.5 : -width, 0, 0] }) },
      { translateY: t.interpolate({ inputRange: [0, 0.7, 1], outputRange: [fromPile ? -height * 0.8 : 0, 0, 0] }) },
      { rotate: t.interpolate({ inputRange: [0, 0.7, 1], outputRange: [fromPile ? '38deg' : '-24deg', '2deg', '0deg'] }) },
    ],
  };
  const place = {
    pointerEvents: exit ? ('none' as const) : ('auto' as const),
    style: [exit ? [styles.leaving, { height: ownHeight }] : styles.stage, travel],
    onLayout: (e: LayoutChangeEvent) => setOwnHeight(e.nativeEvent.layout.height),
  };
  if (!fromPile) return <Animated.View {...place}>{children}</Animated.View>;

  // The turn happens while the card lands. The faces swap when it stands on edge.
  const turn = (from: string, to: string) => ({
    transform: [
      { perspective: 1400 },
      { rotateY: t.interpolate({ inputRange: [0, 0.6, 1], outputRange: [from, from, to] }) },
    ],
  });
  const EDGE = 0.8;
  return (
    <Animated.View {...place}>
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

const styles = StyleSheet.create({
  stage: { flex: 1 },
  leaving: { position: 'absolute', left: 0, right: 0, top: 0 },
  face: { ...StyleSheet.absoluteFillObject },
});
