import type { ReactNode } from 'react';
import { Animated, Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import { buzz, useValue } from '../theme/motion';

type Props = Omit<PressableProps, 'children' | 'style'> & {
  children: ReactNode;
  /** Layout of the touch area. */
  style?: StyleProp<ViewStyle>;
  /** Look of the part that gives way under the finger. Without it the whole touch area does. */
  inner?: StyleProp<ViewStyle>;
  depth?: number;
};

const Touch = Animated.createAnimatedComponent(Pressable);

/** Everything that can be tapped gives way a little and springs back. */
export default function Tap({ children, style, inner, depth = 0.92, onPress, onPressIn, onPressOut, ...rest }: Props) {
  const scale = useValue(1);
  const give = { transform: [{ scale }] };
  const spring = (toValue: number) =>
    Animated.spring(scale, { toValue, speed: 40, bounciness: 12, useNativeDriver: true }).start();

  return (
    <Touch
      accessibilityRole="button"
      {...rest}
      style={inner ? style : [style, give]}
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
      {inner ? <Animated.View style={[inner, give]}>{children}</Animated.View> : children}
    </Touch>
  );
}
