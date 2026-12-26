import { useEffect, useState, type ReactNode } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { receiversOf, roomFor, totalOf } from '../../play/pour';
import type { Answer, Question } from '../../play/run';
import { groupText, sipsText } from '../../play/steps';
import { buzz, useValue } from '../../theme/motion';
import { colors, fonts } from '../../theme/theme';
import BeerGlass from '../BeerGlass';
import BrushButton from '../BrushButton';
import Outlined from '../Outlined';
import Tap from '../Tap';
import Txt from '../Txt';
import { PlayerCap, PlayerGrid } from './PlayerGrid';
import { usePouring } from './usePouring';

export type QuestionProps<K extends Question['kind']> = {
  question: Extract<Question, { kind: K }>;
  /** Everybody at the table. */
  everyone: string[];
  onAnswer: (answer: Answer) => void;
};

export function Ask({ children, hint, right }: { children: string; hint?: string; right?: ReactNode }) {
  return (
    <View style={styles.ask}>
      <Txt font="bold" size={20} center>
        {children}
      </Txt>
      {!!hint && (
        <Txt size={15} center style={styles.hint}>
          {hint}
        </Txt>
      )}
      {right}
    </View>
  );
}

// ------------------------------------------------------------ who is hit? ---

export function PickQuestion({ question, everyone, onAnswer }: QuestionProps<'pick'>) {
  const { ask, hint, from, count, none } = question;
  const [picked, setPicked] = useState<string[]>([]);

  const toggle = (player: string) => {
    const next = picked.includes(player) ? picked.filter((p) => p !== player) : [...picked, player];
    if (next.length === count) onAnswer({ kind: 'pick', players: next });
    else setPicked(next);
  };
  const several = count === 'any';
  const all = picked.length === from.length;

  return (
    <>
      <Ask hint={several ? undefined : hint}>{ask}</Ask>
      <PlayerGrid
        players={from}
        everyone={everyone}
        render={(player, seat) => (
          <PlayerCap name={player} seat={seat} selected={picked.includes(player)} onPress={() => toggle(player)} />
        )}
      />
      <View style={styles.buttons}>
        {several && from.length > 2 && !all && (
          <BrushButton label="Alle" tone="cream" style={styles.small} onPress={() => setPicked(from)} />
        )}
        {several && picked.length > 0 ? (
          <BrushButton
            label="Fertig"
            note={hint && `${groupText(picked, everyone)} ${hint}`}
            style={styles.main}
            onPress={() => onAnswer({ kind: 'pick', players: picked })}
          />
        ) : (
          !!none && (
            <BrushButton label={none} tone="cream" style={styles.main} onPress={() => onAnswer({ kind: 'pick', players: [] })} />
          )
        )}
      </View>
    </>
  );
}

// ---------------------------------------------------- who gets how much? ---

/** The sips are poured from a glass: everybody gets as many as you like, until it is empty. */
export function GiveQuestion({ question, everyone, onAnswer }: QuestionProps<'give'>) {
  const { by, ask, to, sips, minPlayers = 1, maxPlayers = Infinity, none } = question;
  const [note, setNote] = useState('');
  const { amounts, handlers } = usePouring(
    (player, now) => roomFor(player, now, question),
    (now) => {
      buzz([0, 25, 40, 25]);
      if (totalOf(now) >= sips) setNote('Das Glas ist leer. Mit Minus nimmst du etwas zurück.');
      else if (receiversOf(now).length >= maxPlayers) setNote(`Höchstens ${maxPlayers} Personen`);
      else setNote(`Mindestens ${minPlayers} Personen`);
    },
  );
  const left = sips - totalOf(amounts);
  const inOneGo = sips === 1 || maxPlayers === 1;
  const level = useGlassLevel(left / sips);
  /** With many people the card above needs the room more than the glass. */
  const crowd = to.length > 8;

  const title = ask ?? (by ? `${by} verteilt ${sipsText(sips)}` : `${sipsText(sips)} verteilen`);
  const spread = minPlayers > 1 ? `, mindestens ${minPlayers} Personen` : '';

  return (
    <>
      <View style={styles.pot}>
        {!inOneGo && (
          <View>
            <BeerGlass height={crowd ? 62 : 84} level={level} />
            <View style={styles.potNumber}>
              <Outlined size={crowd ? 22 : 28}>{left}</Outlined>
            </View>
          </View>
        )}
        <View style={styles.potText}>
          <Txt font="bold" size={20} center={inOneGo}>
            {title}
          </Txt>
          <Txt size={15} center={inOneGo} style={styles.hint}>
            {inOneGo ? 'An wen?' : note || `Antippen: 1 Schluck, halten: mehr${spread}`}
          </Txt>
        </View>
      </View>
      <PlayerGrid
        players={to}
        everyone={everyone}
        render={(player, seat) =>
          inOneGo ? (
            <PlayerCap name={player} seat={seat} onPress={() => onAnswer({ kind: 'give', amounts: { [player]: sips } })} />
          ) : (
            <PlayerCap name={player} seat={seat} selected={(amounts[player] ?? 0) > 0} {...handlers(player)} />
          )
        }
      />
      <View style={styles.buttons}>
        {!!none && left === sips && (
          <BrushButton label={none} tone="cream" style={styles.small} onPress={() => onAnswer({ kind: 'give', amounts: {} })} />
        )}
        {!inOneGo && (
          <BrushButton
            label="Verteilen"
            note={left > 0 ? `noch ${sipsText(left)} übrig` : 'Alles eingeschenkt'}
            disabled={left > 0}
            inviting={left === 0}
            style={styles.main}
            onPress={() => onAnswer({ kind: 'give', amounts })}
          />
        )}
      </View>
    </>
  );
}

function useGlassLevel(target: number) {
  const level = useValue(target);
  useEffect(() => {
    Animated.spring(level, { toValue: target, speed: 16, bounciness: 6, useNativeDriver: true }).start();
  }, [level, target]);
  return level;
}

/** Everybody has their own number, e.g. their size on a scale. */
export function EachQuestion({ question, everyone, onAnswer }: QuestionProps<'each'>) {
  const { ask, players, min, max } = question;
  const { amounts, handlers } = usePouring((player, now) => max - (now[player] ?? 0));

  return (
    <>
      <Ask hint={`Antippen zählt hoch, ${min} bis ${max}`}>{ask}</Ask>
      <PlayerGrid
        players={players}
        everyone={everyone}
        render={(player, seat) => (
          <PlayerCap name={player} seat={seat} selected={(amounts[player] ?? 0) > 0} {...handlers(player)} />
        )}
      />
      <View style={styles.buttons}>
        <BrushButton
          label="Prost!"
          note={totalOf(amounts) > 0 ? 'Jeder trinkt seine Zahl' : 'Niemand trinkt'}
          style={styles.main}
          onPress={() => onAnswer({ kind: 'each', amounts })}
        />
      </View>
    </>
  );
}

/** For tasks that go around the table: one tap whenever somebody has to drink. */
export function CountQuestion({ question, everyone, onAnswer }: QuestionProps<'count'>) {
  const { ask, players, sips, taps, withPlayer } = question;
  const { amounts, handlers } = usePouring((_, now) => (taps ?? Infinity) - totalOf(now));
  const total = totalOf(amounts);

  useEffect(() => {
    if (taps && total >= taps) {
      const timer = setTimeout(() => onAnswer({ kind: 'count', taps: amounts }), 500);
      return () => clearTimeout(timer);
    }
    // Only the number of taps decides when it is over.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [total, taps]);

  return (
    <>
      <Ask hint={`Jedes Antippen: ${sipsText(sips)}`}>{ask}</Ask>
      <PlayerGrid
        players={players}
        everyone={everyone}
        render={(player, seat) => {
          const { amount, ...rest } = handlers(player);
          return <PlayerCap name={player} seat={seat} selected={amount > 0} {...rest} amount={amount * sips} />;
        }}
      />
      <View style={styles.buttons}>
        <BrushButton
          label="Fertig"
          note={
            total === 0
              ? 'Niemand trinkt'
              : withPlayer
                ? `${withPlayer} trinkt ${sipsText(total * sips)} mit`
                : `zusammen ${sipsText(total * sips)}`
          }
          style={styles.main}
          onPress={() => onAnswer({ kind: 'count', taps: amounts })}
        />
      </View>
    </>
  );
}

// ------------------------------------------------------------- a number ---

export function NumberQuestion({ question, onAnswer }: QuestionProps<'number'>) {
  const { ask, min, max, start = min } = question;
  const [value, setValue] = useState(Math.min(max, Math.max(min, start)));
  const answer = (number: number) => onAnswer({ kind: 'number', value: number });

  // A handful of numbers: tap the right one and done.
  if (max - min < 12) {
    return (
      <>
        <Ask>{ask}</Ask>
        <View style={styles.numbers}>
          {Array.from({ length: max - min + 1 }, (_, i) => min + i).map((number) => (
            <Tap key={number} onPress={() => answer(number)} accessibilityLabel={String(number)} inner={styles.number}>
              <Txt font="display" size={28} color={colors.ink}>
                {number}
              </Txt>
            </Tap>
          ))}
        </View>
      </>
    );
  }

  return (
    <>
      <Ask>{ask}</Ask>
      <View style={styles.stepper}>
        <StepButton sign="−" onStep={() => setValue((v) => Math.max(min, v - 1))} />
        <Outlined size={58} style={styles.value}>
          {value}
        </Outlined>
        <StepButton sign="+" onStep={() => setValue((v) => Math.min(max, v + 1))} />
      </View>
      <View style={styles.buttons}>
        <BrushButton label="Fertig" style={styles.main} onPress={() => answer(value)} />
      </View>
    </>
  );
}

/** Keep it pressed to run through the numbers. */
export function StepButton({ sign, onStep, size = 58 }: { sign: '+' | '−'; onStep: () => void; size?: number }) {
  const [held, setHeld] = useState(false);
  useEffect(() => {
    if (!held) return;
    const timer = setInterval(onStep, 80);
    return () => clearInterval(timer);
  }, [held, onStep]);

  return (
    <Tap
      onPress={onStep}
      onLongPress={() => setHeld(true)}
      onPressOut={() => setHeld(false)}
      delayLongPress={300}
      hitSlop={6}
      accessibilityLabel={sign === '+' ? 'Mehr' : 'Weniger'}
      inner={[styles.step, { width: size, height: size, borderRadius: size / 2 }]}
    >
      <Txt font="bold" size={size * 0.56} color={colors.ink} style={{ lineHeight: size * 0.62, fontFamily: fonts.bold }}>
        {sign}
      </Txt>
    </Tap>
  );
}

// ------------------------------------------------------- just one button ---

export function RevealQuestion({ question, onAnswer }: QuestionProps<'reveal'>) {
  return (
    <View style={styles.buttons}>
      <BrushButton label={question.button ?? 'Auflösung anzeigen'} style={styles.main} onPress={() => onAnswer({ kind: 'ok' })} />
    </View>
  );
}

export function ConfirmQuestion({ question, onAnswer }: QuestionProps<'confirm'>) {
  return (
    <>
      {!!question.ask && <Ask>{question.ask}</Ask>}
      <View style={styles.buttons}>
        <BrushButton label={question.label} style={styles.main} onPress={() => onAnswer({ kind: 'ok' })} />
      </View>
    </>
  );
}

export const styles = StyleSheet.create({
  ask: { paddingHorizontal: 8, marginBottom: 6 },
  hint: { opacity: 0.85, marginTop: 1 },
  buttons: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10, marginTop: 8 },
  main: { flexGrow: 1, flexShrink: 1, maxWidth: 320 },
  small: { minWidth: 104 },
  pot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, marginBottom: 6, paddingHorizontal: 6 },
  potNumber: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  potText: { flexShrink: 1 },
  numbers: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginTop: 6 },
  number: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.amber,
    borderWidth: 4,
    borderColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 22, marginVertical: 4 },
  value: { minWidth: 96, alignItems: 'center' },
  step: {
    backgroundColor: colors.amber,
    borderWidth: 4,
    borderColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
