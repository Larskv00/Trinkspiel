import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import GameModeScreen from './src/screens/GameModeScreen';
import GameScreen from './src/screens/GameScreen';
import PlayerSetupScreen from './src/screens/PlayerSetupScreen';
import StartScreen from './src/screens/StartScreen';
import { colors } from './src/theme/theme';

export type RootStackParamList = {
  Start: undefined;
  GameMode: undefined;
  PlayerSetup: { modeId: string };
  Game: { modeId: string; players: string[] };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

const theme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: colors.ink } };

export default function App() {
  const [loaded, error] = useFonts({
    Knewave: require('./assets/fonts/Knewave.ttf'),
    'Signika-SemiBold': require('./assets/fonts/Signika-SemiBold.ttf'),
    'Signika-Bold': require('./assets/fonts/Signika-Bold.ttf'),
  });
  if (!loaded && !error) return <View style={{ flex: 1, backgroundColor: colors.ink }} />;

  return (
    <>
      <StatusBar style="light" />
      <NavigationContainer theme={theme}>
        <Stack.Navigator screenOptions={{ headerShown: false, animation: 'fade' }}>
          <Stack.Screen name="Start" component={StartScreen} />
          <Stack.Screen name="GameMode" component={GameModeScreen} />
          <Stack.Screen name="PlayerSetup" component={PlayerSetupScreen} />
          <Stack.Screen name="Game" component={GameScreen} options={{ gestureEnabled: false }} />
        </Stack.Navigator>
      </NavigationContainer>
    </>
  );
}
