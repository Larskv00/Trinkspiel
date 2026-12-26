import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { art, capImages } from '../theme/art';
import Txt from './Txt';

type Props = {
  name: string;
  /** Seat at the table, decides the colour. */
  index: number;
  size?: number;
  style?: StyleProp<ViewStyle>;
};

/** Order of the letters on the letter sheet, eight per row. */
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜ0123456789+?!×-ẞ';
const COLUMNS = 8;
const ROWS = 6;

/** The bottle cap that stands for a player everywhere in the app. */
export default function Cap({ name, index, size = 60, style }: Props) {
  return (
    <View style={[{ width: size, height: size }, style]}>
      <Image
        source={capImages[index % capImages.length]}
        style={{ width: size, height: size }}
        resizeMode="contain"
        fadeDuration={0}
      />
      <View style={styles.center}>
        <Initial name={name} size={size * 0.6} />
      </View>
    </View>
  );
}

function Initial({ name, size }: { name: string; size: number }) {
  const first = ([...name.trim()][0] ?? '?').toUpperCase();
  const plain = first.normalize('NFD')[0];
  const place = LETTERS.includes(first) ? LETTERS.indexOf(first) : LETTERS.indexOf(plain);
  if (place < 0) {
    return (
      <Txt font="display" size={size * 0.7}>
        {first}
      </Txt>
    );
  }
  return (
    <View style={{ width: size, height: size, overflow: 'hidden' }}>
      <Image
        source={art.letters}
        fadeDuration={0}
        style={{
          position: 'absolute',
          width: size * COLUMNS,
          height: size * ROWS,
          left: -(place % COLUMNS) * size,
          top: -Math.floor(place / COLUMNS) * size,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
});
