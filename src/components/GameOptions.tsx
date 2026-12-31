import { useState } from 'react';
import { Button, Dialog, Portal, Text } from 'react-native-paper';

import type { Die } from '@/game/dice';
import { useAppTheme } from '@/theme/theme';

import optionsIcon from '../../assets/icons/options.png';
import { DieRoll } from './DieRoll';
import { HeaderButton } from './HeaderButton';

interface GameOptionsProps {
  /** The choices only the game's creator has. */
  creatorActions?: {
    onPickStartingPlayer: () => void;
    onRematch: () => void;
  };
}

/** Dice are only shown on this phone. A rematch cannot be undone, so it asks first. */
export function GameOptions({ creatorActions }: GameOptionsProps) {
  const { spacing } = useAppTheme();
  const [isOpen, setIsOpen] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [die, setDie] = useState<Die | null>(null);
  const open = () => {
    setIsConfirming(false);
    setIsOpen(true);
  };
  const close = () => setIsOpen(false);
  const closeAnd = (action: () => void) => () => {
    close();
    action();
  };

  return (
    <>
      <HeaderButton icon={optionsIcon} label="Options" onPress={open} />
      <Portal>
        <Dialog visible={isOpen} onDismiss={close}>
          <Dialog.Title>{isConfirming ? 'Start a rematch?' : 'Game options'}</Dialog.Title>
          <Dialog.Content style={{ gap: spacing.medium }}>
            {isConfirming ? (
              <Text variant="bodyMedium">
                Life and commander damage are reset for everyone. Players keep their seats.
              </Text>
            ) : (
              <>
                <Button mode="contained-tonal" onPress={closeAnd(() => setDie('d6'))}>
                  Roll a d6
                </Button>
                <Button mode="contained-tonal" onPress={closeAnd(() => setDie('planechase'))}>
                  Roll the planechase die
                </Button>
                {creatorActions && (
                  <>
                    <Button
                      mode="contained-tonal"
                      onPress={closeAnd(creatorActions.onPickStartingPlayer)}
                    >
                      Random starting player
                    </Button>
                    <Button mode="contained-tonal" onPress={() => setIsConfirming(true)}>
                      Rematch
                    </Button>
                  </>
                )}
              </>
            )}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={close}>Cancel</Button>
            {isConfirming && creatorActions && (
              <Button onPress={closeAnd(creatorActions.onRematch)}>Reset and start</Button>
            )}
          </Dialog.Actions>
        </Dialog>
      </Portal>
      {die && <DieRoll die={die} onDismiss={() => setDie(null)} />}
    </>
  );
}
