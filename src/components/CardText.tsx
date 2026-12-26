import type { Segment } from '../play/segments';
import Txt from './Txt';

type Props = { segments: Segment[]; size: number; color: string; accent: string };

/** Card text with names and amounts in the accent colour. */
export default function CardText({ segments, size, color, accent }: Props) {
  return (
    <Txt size={size} color={color} center>
      {segments.map((segment, i) =>
        segment.strong ? (
          <Txt key={i} font="bold" size={size} color={accent}>
            {segment.text}
          </Txt>
        ) : (
          segment.text
        ),
      )}
    </Txt>
  );
}
