import { useEffect, useRef, useState } from 'react';
import type { Amounts } from '../../play/pour';
import { buzz } from '../../theme/motion';

/**
 * Tap a player for one sip, keep the finger down to go on pouring.
 * `room` says how much somebody can still get, `onFull` is called when a tap has nothing left to give.
 */
export function usePouring(room: (player: string, amounts: Amounts) => number, onFull?: (amounts: Amounts) => void) {
  const [amounts, setAmounts] = useState<Amounts>({});
  const latest = useRef(amounts);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const change = (player: string, by: number) => {
    latest.current = { ...latest.current, [player]: Math.max(0, (latest.current[player] ?? 0) + by) };
    setAmounts(latest.current);
  };
  const pour = (player: string) => {
    if (room(player, latest.current) <= 0) return false;
    change(player, 1);
    buzz(7);
    return true;
  };
  const stop = () => clearTimeout(timer.current);
  const keepPouring = (player: string, pause = 150) => {
    if (pour(player)) timer.current = setTimeout(() => keepPouring(player, Math.max(40, pause * 0.9)), pause);
  };
  useEffect(() => stop, []);

  return {
    amounts,
    handlers: (player: string) => ({
      amount: amounts[player] ?? 0,
      onPress: () => {
        if (!pour(player)) onFull?.(latest.current);
      },
      onLongPress: () => keepPouring(player),
      onPressOut: stop,
      onMinus: () => change(player, -1),
    }),
  };
}
