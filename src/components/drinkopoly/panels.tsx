import type { ReactNode } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import type { Settings } from '../../drinkopoly/DrinkopolyContext';
import { inSips } from '../../drinkopoly/scoring';
import type { Pawn } from '../../drinkopoly/types';
import type { Totals } from '../../play/ledger';
import { icons } from '../../theme/art';
import { colors } from '../../theme/theme';
import BrushButton from '../BrushButton';
import Cap from '../Cap';
import Confetti from '../Confetti';
import { StepButton } from '../dock/questions';
import Sheet from '../Sheet';
import Txt from '../Txt';

function Paper({ children }: { children: ReactNode }) {
  return <View style={styles.paper}>{children}</View>;
}

// ------------------------------------------------------------------- intro ---

export function IntroPanel({ onClose }: { onClose: () => void }) {
  return (
    <Sheet
      title="drinkopoly"
      onClose={onClose}
      footer={<BrushButton label="Los geht's (18+)" big inviting onPress={onClose} />}
    >
      <Paper>
        <Txt size={18} color={colors.ink} center>
          Reihum würfeln, auf dem Feld landen, Aufgabe erledigen oder Strafe kassieren. Alkoholfreie Getränke
          sind jederzeit erlaubt – trinkt in Maßen und drängt niemanden. Mit "Ich setze aus" kann jeder
          jederzeit eine Aufgabe folgenlos überspringen.
        </Txt>
      </Paper>
    </Sheet>
  );
}

// ---------------------------------------------------------------- settings ---

type SettingsProps = {
  settings: Settings;
  onChange: (settings: Settings) => void;
  onEndGame: () => void;
  onClose: () => void;
};

export function SettingsPanel({ settings, onChange, onEndGame, onClose }: SettingsProps) {
  const row = (label: string, key: keyof Settings) => (
    <View style={styles.setting}>
      <Txt size={17} color={colors.ink} center>
        {label}
      </Txt>
      <View style={styles.stepper}>
        <StepButton
          sign="−"
          size={48}
          onStep={() => onChange({ ...settings, [key]: Math.max(1, settings[key] - 1) })}
        />
        <Txt font="display" size={34} color={colors.ink} center style={styles.value}>
          {settings[key]}
        </Txt>
        <StepButton sign="+" size={48} onStep={() => onChange({ ...settings, [key]: settings[key] + 1 })} />
      </View>
    </View>
  );

  return (
    <Sheet
      title="settings"
      onClose={onClose}
      footer={<BrushButton label="Weiter spielen" onPress={onClose} />}
    >
      <Paper>
        {row('Standard-Strafe bei "Nicht gemacht"', 'defaultPenalty')}
        {row('1 Kurzer = wie viele Schlücke (Statistik)', 'kurzeRatio')}
        <Txt size={15} color={colors.ink} center style={styles.quiet}>
          Alkoholfreie Getränke sind jederzeit erlaubt. Trinkt in Maßen und drängt niemanden.
        </Txt>
        <BrushButton
          label={'Spiel beenden &\nAuswertung zeigen'}
          tone="red"
          style={styles.end}
          onPress={onEndGame}
        />
      </Paper>
    </Sheet>
  );
}

// ------------------------------------------------------------------- stats ---

type StatsProps = {
  pawns: Pawn[];
  totals: Totals;
  sipsPerShot: number;
  /** The game is over: closing leads back to the start. */
  finished: boolean;
  onClose: () => void;
};

export function StatsPanel({ pawns, totals, sipsPerShot, finished, onClose }: StatsProps) {
  const score = (pawn: Pawn) => inSips(totals[pawn.name], sipsPerShot);
  const ranked = [...pawns].sort((a, b) => score(b) - score(a));
  const shirker = [...pawns].sort((a, b) => b.fines - a.fines)[0];
  const awards = [
    { label: 'Trinkfestester', pawn: ranked[0] },
    ...(shirker.fines > 0 ? [{ label: 'Drückeberger', pawn: shirker }] : []),
    { label: 'Nüchternster', pawn: ranked[ranked.length - 1] },
  ];
  const drunk = ranked.some((pawn) => score(pawn) > 0);

  return (
    <>
      <Sheet
        title={finished ? 'result' : 'stats'}
        onClose={onClose}
        footer={<BrushButton label={finished ? 'Zum Start' : 'Weiter spielen'} onPress={onClose} />}
      >
        {drunk && (
          <View style={styles.awards}>
            {awards.map(({ label, pawn }, i) => (
              <View key={label} style={[styles.award, { transform: [{ rotate: `${(i - 1) * 2.5}deg` }] }]}>
                <Cap name={pawn.name} index={pawns.indexOf(pawn)} size={54} />
                <Txt font="bold" size={17} color={colors.ink} numberOfLines={1}>
                  {pawn.name}
                </Txt>
                <Txt size={13} color={colors.darkRed} center>
                  {label}
                </Txt>
              </View>
            ))}
          </View>
        )}
        <View style={styles.ranking}>
          {ranked.map((pawn, i) => (
            <Rank
              key={pawn.name}
              pawn={pawn}
              place={i + 1}
              seat={pawns.indexOf(pawn)}
              totals={totals}
              score={score(pawn)}
            />
          ))}
        </View>
      </Sheet>
      {finished && <Confetti count={44} duration={3600} />}
    </>
  );
}

type RankProps = { pawn: Pawn; place: number; seat: number; totals: Totals; score: number };

function Rank({ pawn, place, seat, totals, score }: RankProps) {
  const { sips, shots, ex } = totals[pawn.name];
  return (
    <View style={styles.rank}>
      <Txt font="display" size={22} color={colors.darkRed} style={styles.place}>
        {place}
      </Txt>
      <Cap name={pawn.name} index={seat} size={40} />
      <View style={styles.rankText}>
        <Txt font="bold" size={18} color={colors.ink} numberOfLines={1}>
          {pawn.name}
        </Txt>
        <View style={styles.counts}>
          <Count icon="beer" value={sips} />
          <Count icon="shot" value={shots} />
          <Count icon="ex" value={ex} />
          {pawn.jokers > 0 && <Count icon="joker" value={pawn.jokers} />}
        </View>
        {pawn.fines > 0 && (
          <Txt size={13} color={colors.ink} style={styles.quiet}>
            {`davon ${pawn.fines} als Strafe`}
          </Txt>
        )}
      </View>
      <View style={styles.score}>
        <Txt font="display" size={28} color={colors.ink}>
          {score}
        </Txt>
        <Txt size={12} color={colors.ink} style={styles.quiet}>
          in Schlücken
        </Txt>
      </View>
    </View>
  );
}

function Count({ icon, value }: { icon: 'beer' | 'shot' | 'ex' | 'joker'; value: number }) {
  return (
    <View style={styles.count}>
      <Image source={icons[icon]} style={styles.countIcon} resizeMode="contain" fadeDuration={0} />
      <Txt size={15} color={colors.ink}>
        {value}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  paper: {
    backgroundColor: colors.cream,
    borderRadius: 16,
    borderWidth: 4,
    borderColor: colors.ink,
    padding: 20,
    gap: 18,
    boxShadow: '0 8px 18px rgba(0,0,0,0.45)',
  },
  setting: { alignItems: 'center', gap: 8 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  value: { minWidth: 56 },
  quiet: { opacity: 0.7 },
  end: { alignSelf: 'center' },
  awards: { flexDirection: 'row', justifyContent: 'center', gap: 10, marginBottom: 16 },
  award: {
    flex: 1,
    maxWidth: 130,
    alignItems: 'center',
    backgroundColor: colors.amberLight,
    borderWidth: 4,
    borderColor: colors.ink,
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 4,
  },
  ranking: { gap: 9 },
  rank: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: colors.cream,
    borderWidth: 4,
    borderColor: colors.ink,
    borderRadius: 16,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  place: { minWidth: 20 },
  rankText: { flex: 1 },
  counts: { flexDirection: 'row', gap: 10 },
  count: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  countIcon: { width: 20, height: 20 },
  score: { alignItems: 'center' },
});
