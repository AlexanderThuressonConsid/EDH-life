import { useEffect, useRef } from 'react';

/** Runs the action at once and then at every interval, from `start` until `stop`. */
export function useHoldRepeat(action: () => void, intervalMs: number) {
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  // The action can depend on totals that change while the button is held.
  const latestAction = useRef(action);
  useEffect(() => {
    latestAction.current = action;
  });

  const stop = () => clearInterval(timer.current);
  const start = () => {
    stop();
    latestAction.current();
    timer.current = setInterval(() => latestAction.current(), intervalMs);
  };

  // The button can disappear while it is held, such as when the game ends.
  useEffect(() => () => clearInterval(timer.current), []);

  return { start, stop };
}
