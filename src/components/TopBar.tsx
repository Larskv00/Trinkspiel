import type { ReactNode } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { icons } from '../theme/art';
import { colors, MAX_WIDTH } from '../theme/theme';
import Tap from './Tap';

type Props = { onBack: () => void; backLabel?: string; children?: ReactNode; right?: ReactNode };

export default function TopBar({ onBack, backLabel = 'Zurück', children, right }: Props) {
  return (
    <View style={styles.bar}>
      <View style={styles.side}>
        <RoundButton icon="back" label={backLabel} onPress={onBack} />
      </View>
      <View style={styles.middle}>{children}</View>
      <View style={[styles.side, styles.right]}>{right}</View>
    </View>
  );
}

export function RoundButton({ icon, label, onPress }: { icon: keyof typeof icons; label: string; onPress: () => void }) {
  return (
    <Tap onPress={onPress} hitSlop={8} accessibilityLabel={label} inner={styles.round}>
      <Image source={icons[icon]} style={styles.icon} fadeDuration={0} />
    </Tap>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    maxWidth: MAX_WIDTH,
    alignSelf: 'center',
    paddingHorizontal: 12,
    paddingTop: 6,
    minHeight: 50,
  },
  side: { flexDirection: 'row', gap: 8, minWidth: 42 },
  right: { justifyContent: 'flex-end' },
  middle: { flex: 1, alignItems: 'center', paddingHorizontal: 6 },
  round: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.smoke,
    borderWidth: 2,
    borderColor: 'rgba(255,241,214,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: { width: 24, height: 24, tintColor: colors.cream },
});
