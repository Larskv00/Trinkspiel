import { Animated, Image, View, useWindowDimensions } from 'react-native';
import { art } from '../theme/art';
import { useLoop } from '../theme/motion';

/** Bulbs on the drawing (1080 x 220): position and colour. */
const BULBS = [
  [60, 98, '#FFD25E'],
  [190, 140, '#FF4D94'],
  [330, 156, '#5CE0D2'],
  [470, 142, '#FFD25E'],
  [610, 108, '#9B6BFF'],
  [740, 136, '#FF4D94'],
  [880, 154, '#FFD25E'],
  [1010, 120, '#5CE0D2'],
] as const;

/** Fairy lights across the top of the screen; every other bulb takes turns. */
export default function StringLights() {
  const { width } = useWindowDimensions();
  const pulse = useLoop(850, { yoyo: true });
  const scale = width / 1080;
  const glow = 260 * scale;

  return (
    <View style={{ width, height: 220 * scale }} pointerEvents="none">
      {BULBS.map(([x, y, color], i) => (
        <Animated.Image
          key={x}
          source={art.glow}
          fadeDuration={0}
          style={{
            position: 'absolute',
            left: x * scale - glow / 2,
            top: y * scale - glow / 2,
            width: glow,
            height: glow,
            tintColor: color,
            opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: i % 2 ? [0.95, 0.25] : [0.25, 0.95] }),
          }}
        />
      ))}
      <Image source={art.lights} style={{ width, height: 220 * scale }} fadeDuration={0} />
    </View>
  );
}
