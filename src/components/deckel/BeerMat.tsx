import { useEffect, useRef } from 'react';
import { Animated, Image, StyleSheet, View } from 'react-native';
import type { Tally } from '../../play/types';
import { art, icons, tallies } from '../../theme/art';
import { useValue } from '../../theme/motion';
import { colors } from '../../theme/theme';
import Cap from '../Cap';
import Txt from '../Txt';

type Props = {
  name: string;
  index: number;
  tally: Tally;
  size: number;
  /** Rules that change how much somebody drinks right now. */
  notes?: string[];
};

const PER_GROUP = 5;
const GROUPS = 10;
/** Every full lap is drawn in the next colour. */
const PENCILS = [colors.ink, colors.darkRed, '#1546A8', '#1F7A3D'];

/** One player's beer mat: strokes like in the pub, glasses and shots as stamps. */
export default function BeerMat({ name, index, tally, size, notes = [] }: Props) {
  const { sips, shots, ex } = tally;
  const pop = usePop(sips + shots + ex);
  const lap = Math.max(0, Math.ceil(sips / (PER_GROUP * GROUPS)) - 1);
  const onLap = sips - lap * PER_GROUP * GROUPS;
  const group = { width: size * 0.15, height: size * 0.115 };

  return (
    <View
      style={{ width: size }}
      accessible
      accessibilityLabel={`${name}: ${sips} Schlücke, ${shots} Shots, ${ex} Gläser auf ex`}
    >
      <Animated.View style={{ width: size, height: size, transform: [{ scale: pop }] }}>
        <Image source={art.mat} style={{ width: size, height: size }} fadeDuration={0} />
        {Array.from({ length: GROUPS }, (_, i) => {
          const drawn = Math.min(PER_GROUP, onLap - i * PER_GROUP);
          const before = lap > 0;
          if (drawn <= 0 && !before) return null;
          const turn = (360 / GROUPS) * i;
          return (
            <View key={i} style={[styles.spoke, { transform: [{ rotate: `${turn}deg` }] }]}>
              <Image
                source={tallies[(drawn > 0 ? drawn : PER_GROUP) - 1]}
                fadeDuration={0}
                resizeMode="contain"
                style={{
                  ...group,
                  marginTop: size * 0.036,
                  tintColor: PENCILS[(drawn > 0 ? lap : lap - 1) % PENCILS.length],
                }}
              />
            </View>
          );
        })}
        <View style={styles.middle}>
          <Txt font="display" size={size * 0.25} color={colors.ink} style={{ lineHeight: size * 0.3 }}>
            {sips}
          </Txt>
          <Txt
            size={Math.max(11, size * 0.075)}
            color={colors.ink}
            style={{ lineHeight: size * 0.1, marginTop: -size * 0.02 }}
          >
            {sips === 1 ? 'Schluck' : 'Schlücke'}
          </Txt>
          {shots + ex > 0 && (
            <View style={[styles.stamps, { marginTop: size * 0.015 }]}>
              {ex > 0 && <Stamp icon="ex" count={ex} size={size * 0.15} />}
              {shots > 0 && <Stamp icon="shot" count={shots} size={size * 0.15} />}
            </View>
          )}
        </View>
      </Animated.View>
      <View style={styles.name}>
        <Cap name={name} index={index} size={size * 0.24} style={{ marginLeft: -size * 0.02 }} />
        <Txt font="bold" size={size < 125 ? 14 : 17} numberOfLines={1} style={{ flexShrink: 1 }}>
          {name}
        </Txt>
      </View>
      {notes.map((note) => (
        <Txt key={note} size={13} center color={colors.amberLight}>
          {note}
        </Txt>
      ))}
    </View>
  );
}

function Stamp({ icon, count, size }: { icon: 'ex' | 'shot'; count: number; size: number }) {
  return (
    <View style={styles.stamp}>
      <Image
        source={icons[icon]}
        style={{ width: size, height: size }}
        resizeMode="contain"
        fadeDuration={0}
      />
      <Txt font="bold" size={size * 0.78} color={colors.darkRed} style={{ lineHeight: size }}>
        {count}
      </Txt>
    </View>
  );
}

function usePop(value: number) {
  const scale = useValue(1);
  const last = useRef(value);
  useEffect(() => {
    if (value !== last.current) {
      scale.setValue(1.08);
      Animated.spring(scale, { toValue: 1, speed: 24, bounciness: 14, useNativeDriver: true }).start();
    }
    last.current = value;
  }, [value, scale]);
  return scale;
}

const styles = StyleSheet.create({
  spoke: { ...StyleSheet.absoluteFillObject, alignItems: 'center' },
  middle: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  stamps: { flexDirection: 'row', gap: 8 },
  stamp: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  name: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginTop: -10,
    marginHorizontal: -5,
  },
});
