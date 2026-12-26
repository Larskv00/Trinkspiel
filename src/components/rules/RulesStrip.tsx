import { Animated, Image, ScrollView, StyleSheet } from 'react-native';
import type { Effect } from '../../play/types';
import { icons } from '../../theme/art';
import { useEntrance } from '../../theme/motion';
import { colors } from '../../theme/theme';
import Tap from '../Tap';
import Txt from '../Txt';

type Props = { effects: Effect[]; onOpen: (effect: Effect) => void };

/** The rules that are active right now, always in sight above the card. */
export default function RulesStrip({ effects, onOpen }: Props) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.strip}
      contentContainerStyle={styles.content}
    >
      {effects.map((effect) => (
        <Chip key={effect.id} effect={effect} onPress={() => onOpen(effect)} />
      ))}
    </ScrollView>
  );
}

function Chip({ effect, onPress }: { effect: Effect; onPress: () => void }) {
  const appear = useEntrance();
  return (
    <Animated.View style={{ transform: [{ scale: appear }] }}>
      <Tap onPress={onPress} hitSlop={6} accessibilityLabel={`Regel: ${effect.title}`} inner={styles.chip}>
        <Image source={icons.virus} style={styles.icon} />
        <Txt size={14} color={colors.ink} numberOfLines={1} style={styles.title}>
          {effect.title}
        </Txt>
        {effect.left !== undefined && (
          <Txt font="bold" size={14} color={colors.darkRed}>
            {effect.left}
          </Txt>
        )}
      </Tap>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  strip: { flexGrow: 0, flexShrink: 1 },
  content: { gap: 8, paddingHorizontal: 2, alignItems: 'center' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 32,
    paddingLeft: 7,
    paddingRight: 10,
    borderRadius: 16,
    backgroundColor: '#CDE86B',
    borderWidth: 3,
    borderColor: colors.ink,
  },
  icon: { width: 19, height: 19, tintColor: '#2E3D12' },
  title: { maxWidth: 190 },
});
