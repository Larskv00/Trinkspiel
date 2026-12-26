import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useRef, useState } from 'react';
import { Animated, Image, KeyboardAvoidingView, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { RootStackParamList } from '../../App';
import BrushButton from '../components/BrushButton';
import Cap from '../components/Cap';
import TableTop from '../components/TableTop';
import Tap from '../components/Tap';
import TopBar from '../components/TopBar';
import Txt from '../components/Txt';
import { icons, titles } from '../theme/art';
import { buzz, useEntrance, useValue } from '../theme/motion';
import { colors, fonts, MAX_WIDTH } from '../theme/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'PlayerSetup'>;

export default function PlayerSetupScreen({ navigation, route }: Props) {
  const [players, setPlayers] = useState<string[]>([]);
  const [name, setName] = useState('');
  const [taken, setTaken] = useState('');
  const shake = useValue(0);
  const input = useRef<TextInput>(null);

  const addPlayer = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      input.current?.focus();
      return;
    }
    // Drinks are counted by name, so everybody needs their own.
    if (players.some((player) => player.toLowerCase() === trimmed.toLowerCase())) {
      setTaken(trimmed);
      buzz([0, 40, 50, 40]);
      Animated.sequence(
        [1, -1, 0.6, -0.6, 0].map((toValue) => Animated.timing(shake, { toValue, duration: 55, useNativeDriver: true })),
      ).start();
      return;
    }
    setPlayers((prev) => [...prev, trimmed]);
    setName('');
    setTaken('');
    buzz(15);
  };

  const enough = players.length >= 2;
  const hint = taken
    ? `${taken} sitzt schon am Tisch. Nimm einen anderen Namen.`
    : players.length === 0
      ? 'Wer trinkt mit? Mindestens zwei.'
      : players.length === 1
        ? 'Einer fehlt noch.'
        : '';

  return (
    <TableTop>
      <SafeAreaView style={styles.screen}>
        <KeyboardAvoidingView style={styles.screen} behavior="padding">
          <TopBar onBack={() => navigation.goBack()}>
            <Image source={titles.players} style={styles.title} resizeMode="contain" fadeDuration={0} />
          </TopBar>

          <Animated.View
            style={[
              styles.entry,
              { transform: [{ translateX: shake.interpolate({ inputRange: [-1, 1], outputRange: [-12, 12] }) }] },
            ]}
          >
            <TextInput
              ref={input}
              style={styles.input}
              value={name}
              onChangeText={(text) => {
                setName(text);
                setTaken('');
              }}
              placeholder="Name eingeben"
              placeholderTextColor="#8C7480"
              onSubmitEditing={addPlayer}
              submitBehavior="submit"
              returnKeyType="done"
              autoCapitalize="words"
              autoCorrect={false}
              maxLength={20}
              maxFontSizeMultiplier={1.2}
            />
            <Tap onPress={addPlayer} accessibilityLabel="Hinzufügen" inner={styles.add}>
              <Image source={icons.plus} style={styles.plus} fadeDuration={0} />
            </Tap>
          </Animated.View>
          <Txt size={15} center style={styles.hint}>
            {hint}
          </Txt>

          <ScrollView contentContainerStyle={styles.table} keyboardShouldPersistTaps="handled">
            {players.map((player, index) => (
              <Seat
                key={player}
                name={player}
                index={index}
                onRemove={() => setPlayers((prev) => prev.filter((other) => other !== player))}
              />
            ))}
          </ScrollView>

          <View style={styles.footer}>
            <BrushButton
              label="Weiter"
              note={enough ? `mit ${players.length} Leuten` : undefined}
              big
              inviting={enough}
              disabled={!enough}
              style={styles.button}
              onPress={() => navigation.navigate('Game', { modeId: route.params.modeId, players })}
            />
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </TableTop>
  );
}

/** A new player: their bottle cap drops onto the table and spins until it lies still. */
function Seat({ name, index, onRemove }: { name: string; index: number; onRemove: () => void }) {
  const land = useEntrance(null, { bounciness: 15, speed: 9 });
  return (
    <View style={styles.seat}>
      <Animated.View
        style={{
          transform: [
            { translateY: land.interpolate({ inputRange: [0, 1], outputRange: [-90, 0] }) },
            { rotate: land.interpolate({ inputRange: [0, 1], outputRange: ['-260deg', '0deg'] }) },
            { scale: land.interpolate({ inputRange: [0, 1], outputRange: [1.7, 1] }) },
          ],
        }}
      >
        <Cap name={name} index={index} size={78} />
      </Animated.View>
      <Txt font="bold" size={17} numberOfLines={1} style={styles.name}>
        {name}
      </Txt>
      <Tap onPress={onRemove} hitSlop={10} accessibilityLabel={`${name} entfernen`} style={styles.removeSpot} inner={styles.remove}>
        <Image source={icons.close} style={styles.cross} fadeDuration={0} />
      </Tap>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  title: { width: 250, height: 58 },
  entry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    width: '100%',
    maxWidth: MAX_WIDTH,
    alignSelf: 'center',
    paddingHorizontal: 18,
    marginTop: 14,
  },
  input: {
    flex: 1,
    minWidth: 0,
    height: 58,
    backgroundColor: colors.cream,
    borderWidth: 4,
    borderColor: colors.ink,
    borderRadius: 18,
    paddingHorizontal: 16,
    color: colors.ink,
    fontFamily: fonts.text,
    fontSize: 20,
  },
  add: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.amber,
    borderWidth: 4,
    borderColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plus: { width: 32, height: 32, tintColor: colors.ink },
  hint: { minHeight: 22, marginTop: 8, paddingHorizontal: 20 },
  table: {
    flexGrow: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignContent: 'center',
    gap: 14,
    paddingHorizontal: 12,
    paddingVertical: 12,
    maxWidth: MAX_WIDTH,
    width: '100%',
    alignSelf: 'center',
  },
  seat: { width: 100, alignItems: 'center', gap: 3 },
  name: { maxWidth: 104 },
  removeSpot: { position: 'absolute', top: -4, right: 2 },
  remove: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#C8202B',
    borderWidth: 3,
    borderColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cross: { width: 15, height: 15 },
  footer: { alignItems: 'center', paddingBottom: 14, paddingTop: 6 },
  button: { minWidth: 260 },
});
