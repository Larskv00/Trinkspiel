import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, Image, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { icons } from '../../theme/art';
import { useEntrance, useValue } from '../../theme/motion';
import { colors, MAX_WIDTH } from '../../theme/theme';
import Cap from '../Cap';
import Tap from '../Tap';
import Txt from '../Txt';

type GridProps = {
  players: string[];
  /** Everybody at the table, for the colours of the caps. */
  everyone: string[];
  render: (player: string, seat: Seat) => ReactNode;
};

export type Seat = { index: number; size: number; width: number };

/** All players as bottle caps, as large as the screen allows. */
export function PlayerGrid({ players, everyone, render }: GridProps) {
  const window = useWindowDimensions();
  const width = Math.min(window.width, MAX_WIDTH) - 24;
  const count = players.length;
  const columns = count <= 4 ? Math.max(count, 2) : count <= 6 ? 3 : count <= 8 ? 4 : count <= 10 ? 5 : count <= 12 ? 4 : 5;
  const rows = Math.ceil(count / columns);
  const cell = width / columns;
  const small = window.height < 700;
  const largest = rows === 1 ? (small ? 60 : 72) : rows === 2 ? (small ? 48 : 62) : small ? 42 : 50;
  const size = Math.min(largest, cell - 14);

  return (
    <ScrollView
      style={{ maxHeight: window.height * 0.42, flexGrow: 0 }}
      contentContainerStyle={styles.grid}
      showsVerticalScrollIndicator={rows > 3}
      keyboardShouldPersistTaps="handled"
    >
      {players.map((player) => (
        <View key={player} style={{ width: cell, alignItems: 'center' }}>
          {render(player, { index: everyone.indexOf(player), size, width: cell })}
        </View>
      ))}
    </ScrollView>
  );
}

type PlayerCapProps = {
  name: string;
  seat: Seat;
  /** Number on the little sign next to the cap. */
  amount?: number;
  selected?: boolean;
  dimmed?: boolean;
  onPress?: () => void;
  onLongPress?: () => void;
  onPressOut?: () => void;
  onMinus?: () => void;
  /** Read out instead of the bare name. */
  label?: string;
};

export function PlayerCap({
  name,
  seat,
  amount = 0,
  selected,
  dimmed,
  onPress,
  onLongPress,
  onPressOut,
  onMinus,
  label,
}: PlayerCapProps) {
  const appear = useEntrance(null, { delay: 35 * (seat.index % 12) });
  const bump = useBump(amount);
  const button = Math.max(28, seat.size * 0.5);

  return (
    <Animated.View style={{ alignItems: 'center', transform: [{ scale: appear }], opacity: dimmed ? 0.5 : 1 }}>
      <Tap
        onPress={onPress}
        onLongPress={onLongPress}
        onPressOut={onPressOut}
        delayLongPress={280}
        depth={0.86}
        accessibilityLabel={label ?? name}
        accessibilityState={{ selected }}
        style={{ width: seat.width - 2, paddingVertical: 4 }}
        inner={styles.player}
      >
        <Animated.View style={{ transform: [{ scale: bump }] }}>
          {selected && <View style={[styles.ring, { borderRadius: seat.size, margin: -4 }]} />}
          <Cap name={name} index={seat.index} size={seat.size} />
        </Animated.View>
        <Txt size={14} center numberOfLines={1} style={{ maxWidth: seat.width - 6 }}>
          {name}
        </Txt>
      </Tap>
      {amount > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[styles.sign, { left: seat.width / 2 + seat.size * 0.16, transform: [{ scale: bump }, { rotate: '4deg' }] }]}
        >
          <Txt font="bold" size={18} color={colors.ink}>
            {amount}
          </Txt>
        </Animated.View>
      )}
      {selected && !onMinus && amount === 0 && (
        <View pointerEvents="none" style={[styles.sign, { left: seat.width / 2 + seat.size * 0.2 }]}>
          <Image source={icons.check} style={styles.check} />
        </View>
      )}
      {!!onMinus && amount > 0 && (
        <Tap
          onPress={onMinus}
          hitSlop={8}
          accessibilityLabel={`${name}: einen weniger`}
          style={{ position: 'absolute', top: -2, left: seat.width / 2 - seat.size * 0.5 - button * 0.42 }}
          inner={[styles.minus, { width: button, height: button }]}
        >
          <Image source={icons.minus} style={{ width: button * 0.6, height: button * 0.6 }} />
        </Tap>
      )}
    </Animated.View>
  );
}

/** Hops whenever the number goes up. */
function useBump(value: number) {
  const scale = useValue(1);
  const last = useRef(value);
  useEffect(() => {
    if (value > last.current) {
      scale.setValue(1.22);
      Animated.spring(scale, { toValue: 1, speed: 26, bounciness: 14, useNativeDriver: true }).start();
    }
    last.current = value;
  }, [value, scale]);
  return scale;
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', rowGap: 4, paddingTop: 6 },
  player: { alignItems: 'center', gap: 4 },
  ring: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 4,
    borderColor: colors.amberLight,
    boxShadow: '0 0 14px rgba(255,190,60,0.9)',
  },
  sign: {
    position: 'absolute',
    top: -4,
    minWidth: 30,
    height: 28,
    paddingHorizontal: 6,
    borderRadius: 14,
    borderWidth: 3,
    borderColor: colors.ink,
    backgroundColor: colors.amberLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  check: { width: 17, height: 17, tintColor: colors.ink },
  minus: {
    borderRadius: 30,
    borderWidth: 3,
    borderColor: colors.ink,
    backgroundColor: '#C8202B',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
