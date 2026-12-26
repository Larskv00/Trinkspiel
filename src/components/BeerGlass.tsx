import { Animated, Image, StyleSheet, View } from 'react-native';
import { art } from '../theme/art';
import { colors } from '../theme/theme';

type Props = {
  height: number;
  /** 0 = empty, 1 = full. */
  level: Animated.Value | Animated.AnimatedInterpolation<number>;
  color?: string;
};

/** A beer glass whose level can be animated: it runs out with the time or with the sips left to hand out. */
export default function BeerGlass({ height, level, color = colors.amber }: Props) {
  const width = (height * 240) / 420;
  const inner = height * 0.86;
  const drop = level.interpolate({ inputRange: [0, 1], outputRange: [inner, 0], extrapolate: 'clamp' });

  return (
    <View style={{ width, height }}>
      <Image source={art.glassBack} style={styles.layer} fadeDuration={0} />
      <View style={[styles.inside, { left: width * 0.1, right: width * 0.1, top: height * 0.045, height: inner, borderRadius: width * 0.09 }]}>
        <Animated.View style={{ height: inner, transform: [{ translateY: drop }] }}>
          <View style={[styles.beer, { backgroundColor: color, top: height * 0.09 }]} />
          <Image
            source={art.foam}
            fadeDuration={0}
            resizeMode="stretch"
            style={{ position: 'absolute', left: -width * 0.06, top: 0, width: width * 0.92, height: height * 0.2 }}
          />
        </Animated.View>
      </View>
      <Image source={art.glassFront} style={styles.layer} fadeDuration={0} />
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' },
  inside: { position: 'absolute', overflow: 'hidden' },
  beer: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
