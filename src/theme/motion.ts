import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Vibration } from 'react-native';

export const useValue = (initial: number) => useState(() => new Animated.Value(initial))[0];

let reduced = false;
const listeners = new Set<(value: boolean) => void>();
const setReduced = (value: boolean) => {
  reduced = value;
  listeners.forEach((listener) => listener(value));
};
AccessibilityInfo.isReduceMotionEnabled().then(setReduced, () => {});
AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);

/** True when the phone is set to show as little movement as possible. */
export function useReducedMotion() {
  const [value, setValue] = useState(reduced);
  useEffect(() => {
    setValue(reduced);
    listeners.add(setValue);
    return () => {
      listeners.delete(setValue);
    };
  }, []);
  return value;
}

/** Runs from 0 to 1 forever; with `yoyo` back and forth. */
export function useLoop(
  duration: number,
  { delay = 0, yoyo = false }: { delay?: number; yoyo?: boolean } = {},
) {
  const value = useValue(0);
  const still = useReducedMotion();
  useEffect(() => {
    if (still) return;
    const go = (toValue: number) =>
      Animated.timing(value, {
        toValue,
        duration,
        easing: yoyo ? Easing.inOut(Easing.sin) : Easing.linear,
        useNativeDriver: true,
        isInteraction: false,
      });
    const loop = Animated.loop(yoyo ? Animated.sequence([go(1), go(0)]) : go(1));
    const timer = setTimeout(() => loop.start(), delay);
    return () => {
      clearTimeout(timer);
      loop.stop();
    };
  }, [value, still, duration, delay, yoyo]);
  return value;
}

/** Plays once when the component appears, and again whenever `trigger` changes. */
export function useEntrance(trigger: unknown = null, { delay = 0, bounciness = 12, speed = 14 } = {}) {
  const value = useValue(0);
  const still = useReducedMotion();
  useEffect(() => {
    if (still) {
      value.setValue(1);
      return;
    }
    value.setValue(0);
    const animation = Animated.spring(value, { toValue: 1, delay, bounciness, speed, useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [value, still, trigger, delay, bounciness, speed]);
  return value;
}

/** False for a moment after `trigger` changes, so a double tap does not hit what appears next. */
export function useSettled(trigger: string, pause = 350) {
  const [settled, setSettled] = useState<string | null>(null);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(trigger), pause);
    return () => clearTimeout(timer);
  }, [trigger, pause]);
  return settled === trigger;
}

/** Short buzz. Android only, because iOS knows just one long vibration. */
export function buzz(pattern: number | number[] = 10) {
  if (Platform.OS === 'android') Vibration.vibrate(pattern);
}
