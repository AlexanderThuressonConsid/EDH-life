import { useState } from 'react';
import { Button, Dialog, Portal, Text } from 'react-native-paper';

import { useAppTheme } from '@/theme/theme';

interface GameOptionsProps {
  onPickStartingPlayer: () => void;
  onRematch: () => void;
}

/** The choices only the game's creator has. A rematch cannot be undone, so it asks first. */
export function GameOptions({ onPickStartingPlayer, onRematch }: GameOptionsProps) {
  const { spacing } = useAppTheme();
  const [isOpen, setIsOpen] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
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
      <Button onPress={open}>Options</Button>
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
                <Button mode="contained-tonal" onPress={closeAnd(onPickStartingPlayer)}>
                  Random starting player
                </Button>
                <Button mode="contained-tonal" onPress={() => setIsConfirming(true)}>
                  Rematch
                </Button>
              </>
            )}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={close}>Cancel</Button>
            {isConfirming && <Button onPress={closeAnd(onRematch)}>Reset and start</Button>}
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </>
  );
}
