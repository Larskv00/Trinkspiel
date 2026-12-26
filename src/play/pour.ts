/** Sips per player while they are being handed out. */
export type Amounts = Record<string, number>;

export type Pot = { sips: number; minPlayers?: number; maxPlayers?: number };

export const totalOf = (amounts: Amounts) => Object.values(amounts).reduce((sum, amount) => sum + amount, 0);

export const receiversOf = (amounts: Amounts) => Object.keys(amounts).filter((player) => amounts[player] > 0);

/**
 * How many more sips somebody can get. Keeps enough back for the others when
 * the card wants the sips spread over several people.
 */
export function roomFor(player: string, amounts: Amounts, { sips, minPlayers = 1, maxPlayers = Infinity }: Pot): number {
  const receivers = receiversOf(amounts);
  const isNew = !receivers.includes(player);
  if (isNew && receivers.length >= maxPlayers) return 0;
  const missing = minPlayers - receivers.length - (isNew ? 1 : 0);
  return Math.max(0, sips - totalOf(amounts) - Math.max(0, missing));
}
