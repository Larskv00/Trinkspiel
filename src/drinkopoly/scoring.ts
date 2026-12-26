import type { Drink } from '../play/types';

/** How much an emptied glass counts in the ranking, in sips. */
const SIPS_PER_GLASS = 8;

/** Everything somebody drank as one number, for the ranking only. */
export const inSips = (drink: Drink, sipsPerShot: number) =>
  (drink.sips ?? 0) + (drink.shots ?? 0) * sipsPerShot + (drink.ex ?? 0) * SIPS_PER_GLASS;
