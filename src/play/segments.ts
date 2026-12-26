/** A piece of card text; names and amounts are printed in the accent colour. */
export type Segment = { text: string; strong: boolean };

const AMOUNT = /((?:\d+(?: oder \d+)?|einen?|zwei|drei) (?:Schlücken?|Schlucke?|Shots?|Kurzen?))/g;

const NAME = /(\u0001[^\u0002]*\u0002)/;

/** Fills {placeholders} and marks what the players look for first: who and how much. */
export function toSegments(template: string, values: Record<string, string | number> = {}): Segment[] {
  const filled = template.replace(/\{(\w+)\}/g, (whole, key: string) => {
    if (!(key in values)) return whole;
    return key.startsWith('name') ? `\u0001${values[key]}\u0002` : String(values[key]);
  });
  return singular(filled)
    .split(NAME)
    .flatMap((part) =>
      part.startsWith('\u0001')
        ? [{ text: part.slice(1, -1), strong: true }]
        : part.split(AMOUNT).map((text, i) => ({ text, strong: i % 2 === 1 })),
    )
    .filter((segment) => segment.text !== '');
}

const singular = (text: string) => text.replace(/\b1 Schlücke\b/g, '1 Schluck');

export const plainText = (segments: Segment[]) => segments.map((segment) => segment.text).join('');
