import type { ReactNode } from 'react';
import { Animated, Image, StyleSheet, View, useWindowDimensions } from 'react-native';
import { art } from '../theme/art';
import { useLoop } from '../theme/motion';
import { colors } from '../theme/theme';

/** The wooden table everything lies on, with party light wandering across it. */
export default function TableTop({ children }: { children: ReactNode }) {
  const { width, height } = useWindowDimensions();
  const a = useLoop(7000, { yoyo: true });
  const b = useLoop(5200, { yoyo: true });
  const size = Math.max(width, 420) * 1.5;

  return (
    <View style={styles.table}>
      <View style={styles.light}>
        <Image source={art.table} style={styles.fill} resizeMode="cover" fadeDuration={0} />
        <Animated.Image
          source={art.glow}
          style={{
            position: 'absolute',
            width: size,
            height: size,
            left: -size * 0.55,
            top: -size * 0.3,
            tintColor: colors.violet,
            opacity: a.interpolate({ inputRange: [0, 1], outputRange: [0.16, 0.42] }),
            transform: [
              { translateX: a.interpolate({ inputRange: [0, 1], outputRange: [0, width * 0.35] }) },
              { translateY: b.interpolate({ inputRange: [0, 1], outputRange: [0, height * 0.1] }) },
            ],
          }}
        />
        <Animated.Image
          source={art.glow}
          style={{
            position: 'absolute',
            width: size,
            height: size,
            right: -size * 0.5,
            bottom: -size * 0.35,
            tintColor: colors.pink,
            opacity: b.interpolate({ inputRange: [0, 1], outputRange: [0.36, 0.12] }),
            transform: [
              { translateX: b.interpolate({ inputRange: [0, 1], outputRange: [0, -width * 0.3] }) },
              { translateY: a.interpolate({ inputRange: [0, 1], outputRange: [0, -height * 0.12] }) },
            ],
          }}
        />
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  table: { flex: 1, backgroundColor: '#3A1D12', overflow: 'hidden' },
  light: { ...StyleSheet.absoluteFillObject, overflow: 'hidden' },
  fill: { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' },
});
