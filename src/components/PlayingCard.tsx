import { useState, type ReactNode } from 'react';
import { Animated, Image, ScrollView, StyleSheet, View } from 'react-native';
import { art, titles } from '../theme/art';
import type { CardLook } from '../theme/cardLooks';
import { useLoop } from '../theme/motion';
import { colors } from '../theme/theme';
import Txt from './Txt';

type Props = {
  look: CardLook;
  /** Small note in the corner, e.g. "Für alle". */
  badge?: string;
  /** Rough length of the text, decides how large it starts out. */
  length: number;
  /** Receives the text size that fits, and whether there is only little room. */
  children: (size: number, tight: boolean) => ReactNode;
};

const SMALLEST = 15;

export default function PlayingCard({ look, badge, length, children }: Props) {
  const [height, setHeight] = useState(0);
  /** What a card of this height had to give up, because not even the smallest text fitted. */
  const [given, setGiven] = useState({ up: 0, height: 0 });
  const { size, full, measureAgain, onRoom, onNeed } = useFittingSize(startSize(length));
  /** With little room a card goes without its picture (1) and then without the lettering, too (2). */
  const without = Math.max(shortage(height), height <= given.height ? given.up : 0);
  if (full && without < 2) {
    setGiven({ up: without + 1, height });
    measureAgain();
  }
  const tight = without > 0;
  const tiny = without > 1;

  return (
    <View style={styles.card} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
      <View style={[styles.face, { backgroundColor: look.color }]}>
        {!tight && <Drawing look={look} min={Math.min(150, height * 0.27)} max={height * 0.52} />}
        {!tiny && (
          <View style={[styles.title, tight && styles.titleAlone]}>
            <Image
              source={titles[look.title]}
              style={[styles.lettering, height < 430 && styles.smallLettering]}
              resizeMode="contain"
              fadeDuration={0}
            />
          </View>
        )}
        <ScrollView
          key={without}
          style={styles.body}
          contentContainerStyle={[styles.content, tight && styles.tightContent, tiny && styles.tinyContent]}
          showsVerticalScrollIndicator={size === SMALLEST}
          onLayout={(e) => onRoom(e.nativeEvent.layout.height)}
          onContentSizeChange={(_, need) => onNeed(need)}
        >
          {children(size, tight)}
        </ScrollView>
        {!!badge && !tiny && (
          <View style={styles.badge}>
            <Txt font="bold" size={14} color={colors.ink}>
              {badge}
            </Txt>
          </View>
        )}
      </View>
    </View>
  );
}

/** The picture of the card: a comic scene in front of slowly turning rays. */
function Drawing({ look, min, max }: { look: CardLook; min: number; max: number }) {
  const turn = useLoop(48000);
  const breath = useLoop(1700, { yoyo: true });
  const [area, setArea] = useState({ width: 0, height: 0 });
  // Scenes stand on the line, however tall the area gets. Icons float above the lettering.
  const { source, width, height, floats } = look.picture;
  const bottom = floats ? 36 : 2;
  const scale = Math.max(0, Math.min(area.width / width, (area.height - bottom - 6) / height));

  return (
    <View
      style={[styles.drawing, { minHeight: min, maxHeight: max }]}
      onLayout={(e) => setArea(e.nativeEvent.layout)}
    >
      <View style={styles.raysBox}>
        <Animated.Image
          source={art.rays}
          fadeDuration={0}
          style={[
            styles.rays,
            {
              transform: [
                { rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) },
              ],
            },
          ]}
        />
      </View>
      <Image source={art.dots} style={styles.dots} resizeMode="cover" fadeDuration={0} />
      <Animated.Image
        source={source}
        fadeDuration={0}
        style={[
          styles.scene,
          {
            width: width * scale,
            height: height * scale,
            left: (area.width - width * scale) / 2,
            bottom,
            transform: [
              { translateY: breath.interpolate({ inputRange: [0, 1], outputRange: [2, -2] }) },
              { rotate: breath.interpolate({ inputRange: [0, 1], outputRange: ['-0.7deg', '0.7deg'] }) },
            ],
          },
        ]}
      />
      <View style={styles.line} />
    </View>
  );
}

export function CardBack() {
  return (
    <View style={styles.card}>
      <View style={[styles.face, styles.back]}>
        <View style={styles.backFrame}>
          <View style={styles.raysBox}>
            <Image
              source={art.rays}
              style={[styles.rays, { tintColor: colors.amber, opacity: 0.6 }]}
              fadeDuration={0}
            />
          </View>
          <Image source={art.emblem} style={styles.emblem} resizeMode="contain" fadeDuration={0} />
        </View>
      </View>
    </View>
  );
}

function shortage(height: number) {
  if (height === 0 || height >= 270) return 0;
  return height < 150 ? 2 : 1;
}

function startSize(length: number) {
  if (length <= 55) return 29;
  if (length <= 110) return 26;
  if (length <= 180) return 23;
  if (length <= 280) return 20;
  return 18;
}

/** Starts large and shrinks the text until the card can hold it. */
function useFittingSize(largest: number) {
  const [size, setSize] = useState(largest);
  const [room, setRoom] = useState(0);
  /** How tall the text is, and at which size that was measured. */
  const [need, setNeed] = useState({ size: 0, height: 0 });

  const over = room > 0 && need.size === size && need.height > room + 1;
  if (over && size > SMALLEST) {
    // Half as large, text takes a quarter of the room. So few steps are enough, before anybody sees the card.
    const guess = Math.ceil(size * Math.sqrt(room / need.height));
    setSize(Math.max(SMALLEST, Math.min(guess, Math.floor(size * 0.94))));
  }
  return {
    size,
    /** Not even the smallest text fits. */
    full: over && size === SMALLEST,
    measureAgain: () => setNeed({ size: 0, height: 0 }),
    onRoom: (height: number) => {
      if (height > room + 8) setSize(largest);
      setRoom(height);
    },
    onNeed: (height: number) => setNeed({ size, height }),
  };
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: colors.cream,
    borderRadius: 26,
    padding: 8,
    boxShadow: '0 10px 22px rgba(0,0,0,0.5)',
  },
  face: { flex: 1, borderRadius: 19, overflow: 'hidden' },
  drawing: { flexGrow: 3, flexShrink: 1, flexBasis: 0, overflow: 'hidden' },
  raysBox: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  rays: { width: 760, height: 760, tintColor: '#FFFFFF' },
  dots: { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' },
  scene: { position: 'absolute' },
  line: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 5, backgroundColor: colors.ink },
  title: { height: 40, alignItems: 'center' },
  titleAlone: { height: 54 },
  lettering: { position: 'absolute', bottom: -2, width: 336, maxWidth: '100%', height: 77 },
  smallLettering: { width: 270, height: 62, bottom: -8 },
  body: { flexGrow: 1, flexShrink: 1 },
  content: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 18, paddingTop: 6, paddingBottom: 16 },
  tightContent: { paddingTop: 3, paddingBottom: 10 },
  tinyContent: { paddingHorizontal: 10, paddingTop: 6, paddingBottom: 6 },
  badge: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: colors.amberLight,
    borderWidth: 3,
    borderColor: colors.ink,
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 2,
    transform: [{ rotate: '3deg' }],
  },
  back: { backgroundColor: colors.ink, padding: 10 },
  backFrame: {
    flex: 1,
    borderWidth: 3,
    borderColor: colors.amber,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  emblem: { width: '72%', height: '60%' },
});
