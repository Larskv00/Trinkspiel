import type { ReactNode } from 'react';
import { Animated, Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import { buzz, useValue } from '../theme/motion';

type Props = Omit<PressableProps, 'children' | 'style'> & {
  children: ReactNode;
  /** Layout of the touch area. */
  style?: StyleProp<ViewStyle>;
  /** Look of the part that gives way under the finger. */
  inner?: StyleProp<ViewStyle>;
  depth?: number;
};

/** Everything that can be tapped gives way a little and springs back. */
export default function Tap({ children, style, inner, depth = 0.92, onPress, onPressIn, onPressOut, ...rest }: Props) {
  const scale = useValue(1);
  const spring = (toValue: number) =>
    Animated.spring(scale, { toValue, speed: 40, bounciness: 12, useNativeDriver: true }).start();

  return (
    <Pressable
      accessibilityRole="button"
      {...rest}
      style={style}
      onPressIn={(event) => {
        spring(depth);
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        spring(1);
        onPressOut?.(event);
      }}
      onPress={
        onPress &&
        ((event) => {
          buzz();
          onPress(event);
        })
      }
    >
      <Animated.View style={[inner, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
}
