import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Question } from '../../play/run';
import { describe } from '../../play/steps';
import type { Outcome } from '../../play/types';
import type { Runner } from '../../play/useRunner';
import { useEntrance, useSettled } from '../../theme/motion';
import { colors, MAX_WIDTH } from '../../theme/theme';
import BrushButton from '../BrushButton';
import Txt from '../Txt';
import { CoinQuestion, DiceQuestion, RollOffQuestion, SlotQuestion, TimerQuestion } from './chance';
import {
  ConfirmQuestion,
  CountQuestion,
  EachQuestion,
  GiveQuestion,
  NumberQuestion,
  PickQuestion,
  RevealQuestion,
} from './questions';

type Props = {
  runner: Runner;
  outcomes: Outcome[];
  everyone: string[];
  /** Small links below the buttons, e.g. "Skip". */
  links?: { label: string; onPress: () => void }[];
};

/** Below the card: first its buttons, then whatever the tapped button still needs to know. */
export default function Dock({ runner, outcomes, everyone, links = [] }: Props) {
  const insets = useSafeAreaInsets();
  const { run, back } = runner;
  const appear = useEntrance(runner.id, { bounciness: 6, speed: 18 });
  const settled = useSettled(runner.id);
  const footer = [...(back ? [{ label: '‹ Zurück', onPress: back }] : []), ...(back ? [] : links)];

  return (
    <View
      style={[styles.dock, { paddingBottom: Math.max(insets.bottom, 10) }]}
      pointerEvents={settled ? 'auto' : 'none'}
    >
      <Animated.View
        style={{
          opacity: appear.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0, 1, 1] }),
          transform: [{ translateY: appear.interpolate({ inputRange: [0, 1], outputRange: [26, 0] }) }],
        }}
      >
        {run?.question ? (
          <View style={run.question.kind === 'reveal' ? undefined : styles.panel}>
            <AnyQuestion key={runner.id} runner={runner} question={run.question} everyone={everyone} />
          </View>
        ) : (
          <View style={styles.buttons}>
            {outcomes.map((outcome, i) => (
              <BrushButton
                key={outcome.label}
                label={outcome.label}
                note={(outcome.note ?? describe(outcome.steps, everyone)) || undefined}
                tone={i === 0 ? 'amber' : 'cream'}
                style={[styles.button, outcomes.length === 1 && styles.single]}
                onPress={() => runner.start(outcome)}
              />
            ))}
          </View>
        )}
      </Animated.View>
      <View style={styles.links}>
        {footer.map(({ label, onPress }) => (
          <Pressable
            key={label}
            onPress={onPress}
            hitSlop={10}
            accessibilityRole="button"
            style={styles.link}
          >
            <Txt size={15}>{label}</Txt>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function AnyQuestion({
  runner,
  question,
  everyone,
}: {
  runner: Runner;
  question: Question;
  everyone: string[];
}) {
  const common = { everyone, onAnswer: runner.answer, autoplay: runner.autoplay };
  switch (question.kind) {
    case 'pick':
      return <PickQuestion question={question} {...common} />;
    case 'give':
      return <GiveQuestion question={question} {...common} />;
    case 'number':
      return <NumberQuestion question={question} {...common} />;
    case 'each':
      return <EachQuestion question={question} {...common} />;
    case 'count':
      return <CountQuestion question={question} {...common} />;
    case 'slot':
      return <SlotQuestion question={question} {...common} />;
    case 'coin':
      return <CoinQuestion question={question} {...common} />;
    case 'timer':
      return <TimerQuestion question={question} {...common} />;
    case 'dice':
      return <DiceQuestion question={question} {...common} />;
    case 'roll-off':
      return <RollOffQuestion question={question} {...common} />;
    case 'reveal':
      return <RevealQuestion question={question} {...common} />;
    case 'confirm':
      return <ConfirmQuestion question={question} {...common} />;
  }
}

const styles = StyleSheet.create({
  dock: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: 10, paddingTop: 10 },
  panel: {
    backgroundColor: colors.smoke,
    borderRadius: 24,
    paddingTop: 12,
    paddingBottom: 12,
    paddingHorizontal: 2,
  },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 },
  /** Two of them share a row, except on very narrow screens. Three never do. */
  button: { flexGrow: 1, flexBasis: 162 },
  single: { flexGrow: 0, flexBasis: 'auto', minWidth: 230, maxWidth: '100%' },
  links: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 26,
    minHeight: 32,
    alignItems: 'center',
    marginTop: 4,
  },
  link: { opacity: 0.9 },
});
