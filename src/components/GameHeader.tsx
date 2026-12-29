import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Text } from 'react-native-paper';

import { formatGameCode } from '@/game/code';

interface GameHeaderProps {
  code: string;
  onLeave: () => void;
}

/** Children are placed before the button that leads home. */
export function GameHeader({ code, onLeave, children }: PropsWithChildren<GameHeaderProps>) {
  return (
    <View style={styles.header}>
      <Text
        variant="headlineSmall"
        selectable
        accessibilityLabel={`Game code ${[...code].join(' ')}`}
      >
        {formatGameCode(code)}
      </Text>
      <View style={styles.actions}>
        {children}
        <Button onPress={onLeave}>Home</Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  actions: { flexDirection: 'row' },
});
