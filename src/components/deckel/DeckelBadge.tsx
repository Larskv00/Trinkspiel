import { useEffect, useRef } from 'react';
import { Animated, Image, StyleSheet, View } from 'react-native';
import type { Totals } from '../../play/ledger';
import { addTally, emptyTally } from '../../play/steps';
import { icons } from '../../theme/art';
import { useValue } from '../../theme/motion';
import { colors } from '../../theme/theme';
import Tap from '../Tap';
import Txt from '../Txt';

/** What the whole table drank so far. Opens the beer mats. */
export default function DeckelBadge({ totals, onPress }: { totals: Totals; onPress: () => void }) {
  const { sips, shots, ex } = Object.values(totals).reduce((sum, tally) => addTally(sum, tally), emptyTally());

  return (
    <Tap
      onPress={onPress}
      hitSlop={8}
      accessibilityLabel={`Bierdeckel: ${sips} Schlücke, ${shots} Shots, ${ex} Gläser auf ex`}
      inner={styles.badge}
    >
      <Count icon="beer" value={sips} />
      {ex > 0 && <Count icon="ex" value={ex} />}
      {shots > 0 && <Count icon="shot" value={shots} />}
    </Tap>
  );
}

function Count({ icon, value }: { icon: 'beer' | 'ex' | 'shot'; value: number }) {
  const scale = useValue(1);
  const last = useRef(value);
  useEffect(() => {
    if (value > last.current) {
      Animated.sequence([
        Animated.timing(scale, { toValue: 1.45, duration: 130, useNativeDriver: true }),
        Animated.spring(scale, { toValue: 1, speed: 16, bounciness: 16, useNativeDriver: true }),
      ]).start();
    }
    last.current = value;
  }, [value, scale]);

  return (
    <Animated.View style={[styles.count, { transform: [{ scale }] }]}>
      <Image source={icons[icon]} style={styles.icon} resizeMode="contain" fadeDuration={0} />
      <Txt font="bold" size={18}>
        {value}
      </Txt>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 42,
    paddingLeft: 8,
    paddingRight: 13,
    borderRadius: 21,
    backgroundColor: colors.smoke,
    borderWidth: 2,
    borderColor: 'rgba(255,241,214,0.35)',
  },
  count: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  icon: { width: 27, height: 27 },
});
