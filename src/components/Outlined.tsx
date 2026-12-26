import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors } from '../theme/theme';
import Txt from './Txt';

type Props = {
  children: string | number;
  size: number;
  color?: string;
  outline?: string;
  style?: StyleProp<ViewStyle>;
};

const DIRECTIONS = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1.3],
  [-0.7, -0.7],
  [0.7, -0.7],
  [-0.7, 0.9],
  [0.7, 0.9],
];

/** Lettering with a thick dark edge. React Native has no text stroke, so the edge is drawn from shifted copies. */
export default function Outlined({
  children,
  size,
  color = colors.foam,
  outline = colors.ink,
  style,
}: Props) {
  const width = Math.max(2, size * 0.09);
  return (
    <View style={style} accessible accessibilityLabel={String(children)}>
      <View style={[styles.letters, { padding: width }]}>
        {DIRECTIONS.map(([x, y], i) => (
          <Txt
            key={i}
            font="display"
            size={size}
            color={outline}
            numberOfLines={1}
            style={[
              StyleSheet.absoluteFill,
              {
                margin: width,
                letterSpacing: width * 0.4,
                transform: [{ translateX: x * width }, { translateY: y * width }],
              },
            ]}
          >
            {children}
          </Txt>
        ))}
        <Txt
          font="display"
          size={size}
          color={color}
          numberOfLines={1}
          style={{ letterSpacing: width * 0.4 }}
        >
          {children}
        </Txt>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  /** Exactly as wide as the text, so the copies lie on top of each other. */
  letters: { alignSelf: 'center' },
});
