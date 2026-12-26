import { useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { drinks } from '../../play/steps';
import type { Effect } from '../../play/types';
import { art } from '../../theme/art';
import { colors } from '../../theme/theme';
import BrushButton from '../BrushButton';
import { PlayerCap, PlayerGrid } from '../dock/PlayerGrid';
import Sheet from '../Sheet';
import Txt from '../Txt';

type Props = {
  effects: Effect[];
  everyone: string[];
  /** What a rule is counted in: cards, or turns on the board. */
  unit: [string, string];
  onBreak: (effect: Effect, player: string) => void;
  onEnd: (effect: Effect) => void;
  onClose: () => void;
};

/** All active rules to read again, with the button for whoever breaks one. */
export default function RulesPanel({ effects, everyone, unit, onBreak, onEnd, onClose }: Props) {
  const [catching, setCatching] = useState<string | null>(null);
  const caught = (effect: Effect, player: string) => {
    setCatching(null);
    onClose();
    onBreak(effect, player);
  };

  return (
    <Sheet title="rules" onClose={onClose} footer={<BrushButton label="Weiter spielen" onPress={onClose} />}>
      <View style={styles.notes}>
        {effects.map((effect, i) => {
          const { penalty } = effect;
          return (
            <View key={effect.id} style={[styles.note, { transform: [{ rotate: i % 2 ? '0.7deg' : '-0.7deg' }] }]}>
              <Image source={art.tape} style={styles.tape} fadeDuration={0} />
              <Txt font="bold" size={19} color={colors.darkRed} center>
                {effect.title}
              </Txt>
              {effect.text !== effect.title && (
                <Txt size={16} color={colors.ink} center style={styles.text}>
                  {effect.text}
                </Txt>
              )}
              <Txt size={14} color={colors.ink} center style={styles.left}>
                {lifetime(effect, unit)}
              </Txt>
              {penalty && catching !== effect.id && (
                <BrushButton
                  label={penalty.label}
                  note={penalty.who.length === 1 ? `${penalty.who[0]} ${drinks(penalty.drink)}` : drinks(penalty.drink)}
                  tone="red"
                  style={styles.button}
                  onPress={() => (penalty.who.length === 1 ? caught(effect, penalty.who[0]) : setCatching(effect.id))}
                />
              )}
              {penalty && catching === effect.id && (
                <View style={styles.grid}>
                  <Txt font="bold" size={17} center>
                    Wen hat es erwischt?
                  </Txt>
                  <PlayerGrid
                    players={penalty.who}
                    everyone={everyone}
                    render={(player, seat) => (
                      <PlayerCap name={player} seat={seat} onPress={() => caught(effect, player)} />
                    )}
                  />
                </View>
              )}
              <Pressable onPress={() => onEnd(effect)} hitSlop={8} accessibilityRole="button">
                <Txt size={15} color={colors.ink} center style={styles.end}>
                  Regel beenden
                </Txt>
              </Pressable>
            </View>
          );
        })}
      </View>
    </Sheet>
  );
}

function lifetime({ left, endsAt }: Effect, [one, many]: [string, string]) {
  if (endsAt !== undefined) {
    const minutes = Math.max(1, Math.ceil((endsAt - Date.now()) / 60_000));
    return `gilt noch ${minutes} ${minutes === 1 ? 'Minute' : 'Minuten'}`;
  }
  if (left !== undefined) return `gilt noch ${left} ${left === 1 ? one : many}`;
  return 'gilt bis zum Ende des Spiels';
}

const styles = StyleSheet.create({
  notes: { gap: 26, paddingTop: 14, paddingBottom: 10 },
  note: {
    backgroundColor: colors.cream,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 14,
    gap: 6,
    boxShadow: '0 6px 14px rgba(0,0,0,0.45)',
  },
  tape: { position: 'absolute', top: -14, alignSelf: 'center', width: 104, height: 32 },
  text: { marginTop: 2 },
  left: { opacity: 0.7 },
  button: { alignSelf: 'center', marginTop: 4, minWidth: 230 },
  grid: { backgroundColor: colors.ink, borderRadius: 18, paddingVertical: 10, marginHorizontal: -8, alignItems: 'center' },
  end: { textDecorationLine: 'underline', paddingVertical: 6, opacity: 0.75 },
});
