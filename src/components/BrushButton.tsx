import { Animated, Image, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { art } from '../theme/art';
import { useLoop } from '../theme/motion';
import { colors } from '../theme/theme';
import Tap from './Tap';
import Txt from './Txt';

type Props = {
  label: string;
  /** Small second line, e.g. "Max trinkt 3 Schlücke". */
  note?: string;
  onPress: () => void;
  tone?: keyof typeof TONES;
  disabled?: boolean;
  /** Breathes to show where to go next. */
  inviting?: boolean;
  big?: boolean;
  style?: StyleProp<ViewStyle>;
};

const TONES = {
  amber: { paint: colors.amber, text: colors.ink },
  cream: { paint: colors.cream, text: colors.ink },
  red: { paint: '#C8202B', text: colors.foam },
};

/** A brush stroke with text on it. */
export default function BrushButton({
  label,
  note,
  onPress,
  tone = 'amber',
  disabled,
  inviting,
  big,
  style,
}: Props) {
  const { paint, text } = TONES[tone];
  const breath = useLoop(900, { yoyo: true });
  const breathing = inviting && {
    transform: [{ scale: breath.interpolate({ inputRange: [0, 1], outputRange: [1, 1.035] }) }],
  };
  const stroke = tone === 'cream' ? art.brush2 : art.brush;

  return (
    <Tap
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={note ? `${label}, ${note}` : label}
      accessibilityState={{ disabled }}
      style={[styles.button, big && styles.big, style, disabled && styles.disabled]}
    >
      <Animated.View style={[styles.stroke, breathing]}>
        <Image
          source={stroke}
          style={[styles.paint, styles.shadow]}
          resizeMode="stretch"
          fadeDuration={0}
        />
        <Image
          source={stroke}
          style={[styles.paint, { tintColor: paint }]}
          resizeMode="stretch"
          fadeDuration={0}
        />
      </Animated.View>
      <Animated.View style={[styles.text, breathing]}>
        <Txt
          font="bold"
          size={big ? 24 : 20}
          color={text}
          center
          numberOfLines={2}
          adjustsFontSizeToFit
          minimumFontScale={0.75}
        >
          {label}
        </Txt>
        {!!note && (
          <Txt size={14} color={text} center numberOfLines={3} style={styles.note}>
            {note}
          </Txt>
        )}
      </Animated.View>
    </Tap>
  );
}

const styles = StyleSheet.create({
  /**
   * As high as its text, or as its neighbour in a row. Nothing in here may use flexGrow:
   * phones (unlike browsers) blow that up to the whole screen when the button is centred.
   */
  button: {
    minWidth: 150,
    minHeight: 62,
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 24,
  },
  disabled: { opacity: 0.45 },
  big: { minHeight: 74, paddingHorizontal: 44 },
  /** The bristles stick out a little, so the text stays on solid paint. */
  stroke: { position: 'absolute', left: -5, right: -5, top: 0, bottom: 0 },
  paint: { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' },
  shadow: { tintColor: colors.ink, opacity: 0.55, top: 5 },
  text: { alignItems: 'center' },
  note: { opacity: 0.86, marginTop: -1 },
});
