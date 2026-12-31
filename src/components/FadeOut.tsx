import { useEffect, useState, type PropsWithChildren } from 'react';
import { Animated } from 'react-native';

export const FADE_MS = 1000;

interface FadeOutProps {
  /** How long the children are fully visible before they start to fade. */
  steadyMs: number;
}

/** Shows its children for a while, and then fades them away. Change its key to start again. */
export function FadeOut({ steadyMs, children }: PropsWithChildren<FadeOutProps>) {
  const [opacity] = useState(() => new Animated.Value(1));
  const [isGone, setIsGone] = useState(false);

  useEffect(() => {
    const fade = Animated.timing(opacity, {
      toValue: 0,
      delay: steadyMs,
      duration: FADE_MS,
      useNativeDriver: true,
    });
    fade.start();
    const timer = setTimeout(() => setIsGone(true), steadyMs + FADE_MS);
    return () => {
      fade.stop();
      clearTimeout(timer);
    };
  }, [opacity, steadyMs]);

  return isGone ? null : <Animated.View style={{ opacity }}>{children}</Animated.View>;
}
