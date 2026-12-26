import { useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import type { Totals } from '../../play/ledger';
import type { Effect, Tally } from '../../play/types';
import { MAX_WIDTH, colors } from '../../theme/theme';
import BrushButton from '../BrushButton';
import { StepButton } from '../dock/questions';
import Sheet from '../Sheet';
import Tap from '../Tap';
import Txt from '../Txt';
import BeerMat from './BeerMat';

type Props = {
  players: string[];
  totals: Totals;
  effects: Effect[];
  onCorrect: (player: string, kind: keyof Tally, by: number) => void;
  onClose: () => void;
  onExit: () => void;
};

const KINDS: { kind: keyof Tally; label: string }[] = [
  { kind: 'sips', label: 'Schlücke' },
  { kind: 'ex', label: 'Gläser auf ex' },
  { kind: 'shots', label: 'Shots' },
];

/** All beer mats on the table. Tapping one lets you put a wrong count right. */
export default function DeckelPanel({ players, totals, effects, onCorrect, onClose, onExit }: Props) {
  const window = useWindowDimensions();
  const width = Math.min(window.width, MAX_WIDTH) - 28;
  const columns = players.length <= 6 ? 2 : 3;
  const rows = Math.ceil(players.length / columns);
  const size = Math.max(
    100,
    Math.min(200, (width - (columns - 1) * 12) / columns, (window.height - 240) / rows - 42),
  );
  const [open, setOpen] = useState<string | null>(null);

  if (open !== null) {
    const done = () => setOpen(null);
    return (
      <Sheet
        title="deckel"
        onClose={done}
        footer={<BrushButton label="Fertig" onPress={done} style={styles.done} />}
      >
        <View style={styles.single}>
          <BeerMat
            name={open}
            index={players.indexOf(open)}
            tally={totals[open]}
            size={Math.min(230, window.height * 0.28)}
            notes={notesFor(open, effects)}
          />
          <View style={styles.editor}>
            {KINDS.map(({ kind, label }) => (
              <View key={kind} style={styles.row}>
                <Txt size={18} color={colors.ink} style={styles.label}>
                  {label}
                </Txt>
                <StepButton sign="−" size={46} onStep={() => onCorrect(open, kind, -1)} />
                <Txt font="display" size={26} center color={colors.ink} style={styles.value}>
                  {totals[open][kind]}
                </Txt>
                <StepButton sign="+" size={46} onStep={() => onCorrect(open, kind, 1)} />
              </View>
            ))}
          </View>
        </View>
      </Sheet>
    );
  }

  return (
    <Sheet
      title="deckel"
      onClose={onClose}
      footer={
        <>
          <BrushButton label="Spiel beenden" tone="cream" onPress={onExit} style={styles.button} />
          <BrushButton label="Weiter spielen" onPress={onClose} style={styles.button} />
        </>
      }
    >
      <View style={styles.mats}>
        {players.map((player, index) => (
          <Tap
            key={player}
            depth={0.95}
            onPress={() => setOpen(player)}
            accessibilityHint="Antippen, um den Stand zu ändern"
          >
            <BeerMat
              name={player}
              index={index}
              tally={totals[player]}
              size={size}
              notes={notesFor(player, effects)}
            />
          </Tap>
        ))}
      </View>
      <Txt size={14} center style={styles.hint}>
        Verzählt? Deckel antippen und ändern.
      </Txt>
    </Sheet>
  );
}

/** Short reminder of the rules that change somebody's drinks. */
function notesFor(player: string, effects: Effect[]): string[] {
  return effects.flatMap(({ modifier: m }) => {
    if (!m) return [];
    if (m.kind === 'double' && m.player === player) return ['trinkt doppelt'];
    if (m.kind === 'immune' && m.player === player) return ['ist immun'];
    if (m.kind === 'stand-in' && m.from === player) return [`${m.to} trinkt dafür`];
    if (m.kind === 'follow' && m.follower === player) return [`trinkt mit ${m.leader}`];
    if (m.kind === 'together' && m.players.includes(player)) return ['trinkt gemeinsam'];
    return [];
  });
}

const styles = StyleSheet.create({
  mats: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 12, rowGap: 18 },
  hint: { marginTop: 18, opacity: 0.8 },
  single: { alignItems: 'center', gap: 16 },
  editor: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: colors.cream,
    borderRadius: 22,
    borderWidth: 4,
    borderColor: colors.ink,
    padding: 14,
    gap: 8,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  label: { flex: 1 },
  value: { minWidth: 48, lineHeight: 34 },
  button: { flexGrow: 1, flexBasis: '40%' },
  done: { minWidth: 220 },
});
