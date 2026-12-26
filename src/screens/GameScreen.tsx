import { useEffect, useMemo, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../App';
import CardStage from '../components/CardStage';
import DeckelBadge from '../components/deckel/DeckelBadge';
import DeckelPanel from '../components/deckel/DeckelPanel';
import Dock from '../components/dock/Dock';
import GameCard from '../components/GameCard';
import RoundSplash from '../components/RoundSplash';
import RulesPanel from '../components/rules/RulesPanel';
import RulesStrip from '../components/rules/RulesStrip';
import TableTop from '../components/TableTop';
import TopBar from '../components/TopBar';
import Txt from '../components/Txt';
import { gameModes } from '../data/gameModes';
import { GameProvider, useGame } from '../game/GameContext';
import type { Run } from '../play/run';
import { useRunner } from '../play/useRunner';
import { MAX_WIDTH } from '../theme/theme';
import DrinkopolyScreen from './DrinkopolyScreen';

type Props = NativeStackScreenProps<RootStackParamList, 'Game'>;

export default function GameScreen({ route, navigation }: Props) {
  const { players, modeId } = route.params;
  const multiplier = gameModes.find((mode) => mode.id === modeId)?.multiplier;
  const exit = () => navigation.popToTop();

  if (multiplier === undefined) return <DrinkopolyScreen players={players} onExit={exit} />;
  return (
    <GameProvider players={players} multiplier={multiplier}>
      <CardTable onExit={exit} />
    </GameProvider>
  );
}

function CardTable({ onExit }: { onExit: () => void }) {
  const game = useGame();
  const { players, totals, effects, drawn, cardKey } = game;
  const [sheet, setSheet] = useState<'deckel' | 'rules' | null>(null);
  const [backwards, setBackwards] = useState(false);

  const finish = (run: Run) => {
    setBackwards(false);
    game.finish(run);
  };
  const undo = () => {
    setBackwards(true);
    game.undo();
  };
  const runner = useRunner({
    // A stolen card keeps its place in the deck but starts over with new names.
    taskKey: `${cardKey}-${drawn.names.name}`,
    outcomes: drawn.outcomes,
    players,
    effects,
    onFinish: finish,
  });
  const revealed = runner.run?.revealed ?? false;
  const shown = useMemo(() => ({ drawn, revealed }), [drawn, revealed]);

  useEffect(() => {
    // Leaving by accident would throw the counts away, so back leads to the beer mats first.
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      setSheet('deckel');
      return true;
    });
    return () => back.remove();
  }, []);

  const { skip } = drawn;
  const links = [
    ...(game.thief ? [{ label: `${game.thief} klaut die Aufgabe`, onPress: game.steal }] : []),
    ...(skip ? [{ label: 'Skip (×5 Schlücke)', onPress: () => runner.start(skip) }] : []),
  ];

  return (
    <TableTop>
      <SafeAreaView style={styles.screen} edges={EDGES}>
        <TopBar
          onBack={() => setSheet('deckel')}
          backLabel="Bierdeckel und Spielende"
          right={<DeckelBadge totals={totals} onPress={() => setSheet('deckel')} />}
        >
          <Txt size={17}>{`Karte ${game.cardNumber}`}</Txt>
        </TopBar>

        <View style={styles.strip}>
          {game.undoable && (
            <Pressable onPress={undo} hitSlop={8} accessibilityRole="button">
              <Txt size={15}>{game.undoable === 'card' ? '‹ Vorherige Karte' : '‹ Strafe zurücknehmen'}</Txt>
            </Pressable>
          )}
          <RulesStrip effects={effects} onOpen={() => setSheet('rules')} />
        </View>

        <View style={styles.card}>
          <CardStage
            cardKey={cardKey}
            value={shown}
            backwards={backwards}
            render={(value) => (
              <GameCard {...value} onReveal={() => runner.run?.question?.kind === 'reveal' && runner.answer({ kind: 'ok' })} />
            )}
          />
        </View>

        <Dock runner={runner} outcomes={drawn.outcomes} everyone={players} links={links} />
      </SafeAreaView>

      <RoundSplash round={game.round} everyone={players} />

      {sheet === 'deckel' && (
        <DeckelPanel
          players={players}
          totals={totals}
          effects={effects}
          onCorrect={game.correct}
          onClose={() => setSheet(null)}
          onExit={onExit}
        />
      )}
      {sheet === 'rules' && effects.length > 0 && (
        <RulesPanel
          effects={effects}
          everyone={players}
          unit={['Karte', 'Karten']}
          onBreak={game.breakRule}
          onEnd={game.endRule}
          onClose={() => setSheet(null)}
        />
      )}
    </TableTop>
  );
}

/** The dock keeps the distance at the bottom. `off` has to be said, browsers add an edge that is just missing. */
const EDGES = { top: 'additive', left: 'additive', right: 'additive', bottom: 'off' } as const;

const styles = StyleSheet.create({
  screen: { flex: 1 },
  strip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 40,
    width: '100%',
    maxWidth: MAX_WIDTH,
    alignSelf: 'center',
    paddingHorizontal: 14,
  },
  card: { flex: 1, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: 14 },
});
