import { Text, type TextProps } from 'react-native';
import { colors, fonts } from '../theme/theme';

type Props = TextProps & {
  size?: number;
  color?: string;
  font?: keyof typeof fonts;
  center?: boolean;
};

export default function Txt({ size = 16, color = colors.cream, font = 'text', center, style, ...rest }: Props) {
  return (
    <Text
      maxFontSizeMultiplier={1.2}
      {...rest}
      style={[
        {
          fontFamily: fonts[font],
          fontSize: size,
          lineHeight: Math.round(size * 1.28),
          color,
          includeFontPadding: false,
        },
        center && { textAlign: 'center' },
        style,
      ]}
    />
  );
}
