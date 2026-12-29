import { StyleSheet, View } from 'react-native';
import { Button, Text } from 'react-native-paper';

import { formatGameCode } from '@/game/code';

interface GameHeaderProps {
  code: string;
  onLeave: () => void;
}

export function GameHeader({ code, onLeave }: GameHeaderProps) {
  return (
    <View style={styles.header}>
      <Text
        variant="headlineSmall"
        selectable
        accessibilityLabel={`Game code ${[...code].join(' ')}`}
      >
        {formatGameCode(code)}
      </Text>
      <Button onPress={onLeave}>Home</Button>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
