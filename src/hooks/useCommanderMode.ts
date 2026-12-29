import { useState } from 'react';

type CommanderMode =
  | { status: 'off' }
  | { status: 'choosing' }
  | { status: 'attacked'; attacker: number };

/** Tracks whether life changes count as commander damage, and which seat deals it. */
export function useCommanderMode() {
  const [mode, setMode] = useState<CommanderMode>({ status: 'off' });

  return {
    isActive: mode.status !== 'off',
    attacker: mode.status === 'attacked' ? mode.attacker : null,
    toggle: () => setMode({ status: mode.status === 'off' ? 'choosing' : 'off' }),
    chooseAttacker: (attacker: number) => setMode({ status: 'attacked', attacker }),
  };
}
