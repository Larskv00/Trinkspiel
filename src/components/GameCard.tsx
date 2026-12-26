import { useMemo, type ReactNode } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import type { DrawnCard } from '../game/deck';
import { plainText } from '../play/segments';
import { cardLook } from '../theme/cardLooks';
import { useEntrance } from '../theme/motion';
import { colors } from '../theme/theme';
import CardText from './CardText';
import ClueCap from './ClueCap';
import PlayingCard from './PlayingCard';
import Txt from './Txt';

type Props = { drawn: DrawnCard; revealed: boolean; onReveal: () => void };

/** The front of a card from the deck, with the extras some categories have. */
export default function GameCard({ drawn, revealed, onReveal }: Props) {
  const { card, text, solution, challengeClue, outcomes } = drawn;
  const look = useMemo(() => cardLook(card, outcomes), [card, outcomes]);
  const ink = { color: look.text, accent: look.accent };
  const length =
    plainText(text).length + (card.render === 'twist' && revealed ? plainText(solution).length : 0);

  const body = (size: number, tight: boolean): ReactNode => {
    switch (card.render) {
      case 'challenge':
        return (
          <View style={tight ? styles.beside : styles.stack}>
            {challengeClue && tight && (
              <ClueCap clue={challengeClue.value} revealed={revealed} size={86} onReveal={onReveal} />
            )}
            <View style={tight && styles.shrink}>
              <Txt font="bold" size={size} color={look.accent} center>
                {card.challengeCategory}
              </Txt>
              {challengeClue && (
                <Txt
                  size={Math.max(15, size * 0.72)}
                  color={look.text}
                  center
                >{`${challengeClue.label}:`}</Txt>
              )}
            </View>
            {challengeClue && !tight && (
              <>
                <ClueCap
                  clue={challengeClue.value}
                  revealed={revealed}
                  size={size * 4.4}
                  onReveal={onReveal}
                />
                {!revealed && (
                  <Txt size={15} color={look.text} center style={styles.hint}>
                    Antippen zum Aufdecken
                  </Txt>
                )}
              </>
            )}
          </View>
        );
      case 'vote':
        return (
          <View style={styles.stack}>
            <CardText segments={text} size={size} {...ink} />
            <View style={styles.vote}>
              <VoteSign tilt="-3deg">{card.optionA}</VoteSign>
              <VoteSign tilt="3deg">{card.optionB}</VoteSign>
            </View>
          </View>
        );
      case 'quiz':
        return (
          <View style={styles.stack}>
            <Txt font="bold" size={size * 0.82} color={look.accent} center>
              {card.quizPrompt}
            </Txt>
            <Txt size={size * 1.7} center numberOfLines={2} adjustsFontSizeToFit style={styles.emoji}>
              {plainText(text)}
            </Txt>
            {revealed && (
              <Solution>
                <Txt font="bold" size={size} color={colors.ink} center>
                  {plainText(solution)}
                </Txt>
              </Solution>
            )}
          </View>
        );
      case 'twist':
        return (
          <View style={styles.stack}>
            {!(tight && revealed) && <CardText segments={text} size={size} {...ink} />}
            {revealed && (
              <Solution>
                <CardText segments={solution} size={size} color={colors.ink} accent={colors.darkRed} />
              </Solution>
            )}
          </View>
        );
      default:
        return <CardText segments={text} size={size} {...ink} />;
    }
  };

  return (
    <PlayingCard
      look={look}
      badge={card.forAll && card.category !== 'alle' ? 'Für alle' : undefined}
      length={length}
    >
      {body}
    </PlayingCard>
  );
}

function VoteSign({ tilt, children }: { tilt: string; children?: string }) {
  return (
    <View style={[styles.sign, { transform: [{ rotate: tilt }] }]}>
      <Txt font="bold" size={19} color={colors.ink} center>
        {children}
      </Txt>
    </View>
  );
}

/** The uncovered half of a card pops up like a label stuck on top. */
function Solution({ children }: { children: ReactNode }) {
  const pop = useEntrance(null, { bounciness: 14, speed: 12 });
  return (
    <Animated.View
      style={[
        styles.solution,
        {
          transform: [
            { scale: pop },
            { rotate: pop.interpolate({ inputRange: [0, 1], outputRange: ['-12deg', '-1deg'] }) },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 8 },
  beside: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16 },
  shrink: { flexShrink: 1 },
  hint: { opacity: 0.85 },
  vote: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12, marginTop: 6 },
  sign: {
    backgroundColor: colors.amberLight,
    borderWidth: 4,
    borderColor: colors.ink,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 7,
    maxWidth: '100%',
  },
  emoji: { includeFontPadding: true },
  solution: {
    alignSelf: 'center',
    backgroundColor: colors.foam,
    borderWidth: 4,
    borderColor: colors.ink,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginTop: 4,
  },
});
