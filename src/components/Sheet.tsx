import { useEffect, type ReactNode } from 'react';
import { Animated, BackHandler, Image, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { art, titles } from '../theme/art';
import { useEntrance } from '../theme/motion';
import { MAX_WIDTH } from '../theme/theme';

type Props = {
  title: keyof typeof titles;
  onClose: () => void;
  children: ReactNode;
  /** Buttons that stay visible below the scrolling part. */
  footer?: ReactNode;
};

/** A second table top that slides over the game. Closing it leads back to the same card. */
export default function Sheet({ title, onClose, children, footer }: Props) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const rise = useEntrance(null, { bounciness: 5, speed: 16 });

  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => back.remove();
  }, [onClose]);

  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: rise }]}>
        <Image source={art.table} style={styles.table} resizeMode="cover" fadeDuration={0} />
        <Pressable style={[StyleSheet.absoluteFill, styles.shade]} onPress={onClose} accessibilityLabel="Schließen" />
      </Animated.View>
      <Animated.View
        pointerEvents="box-none"
        style={[
          styles.sheet,
          {
            paddingTop: insets.top + 10,
            paddingBottom: Math.max(insets.bottom, 12),
            transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [height * 0.5, 0] }) }],
          },
        ]}
      >
        <Image source={titles[title]} style={styles.title} resizeMode="contain" fadeDuration={0} />
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
        {!!footer && <View style={styles.footer}>{footer}</View>}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  table: { position: 'absolute', width: '100%', height: '100%' },
  shade: { backgroundColor: 'rgba(27,13,22,0.5)' },
  sheet: { flex: 1, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  title: { width: 330, maxWidth: '92%', height: 76, alignSelf: 'center' },
  scroll: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: 14, paddingTop: 8, paddingBottom: 16, justifyContent: 'center' },
  footer: { flexDirection: 'row', justifyContent: 'center', gap: 10, paddingHorizontal: 12, paddingTop: 10 },
});
