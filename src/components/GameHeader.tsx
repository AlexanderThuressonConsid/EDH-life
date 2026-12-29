import { StyleSheet, View } from 'react-native';
import { Button, Text } from 'react-native-paper';

import { formatGameCode } from '@/game/code';

interface GameHeaderProps {
  code: string;
  playerCount: number;
  maxPlayers: number;
  onLeave: () => void;
}

export function GameHeader({ code, playerCount, maxPlayers, onLeave }: GameHeaderProps) {
  return (
    <View style={styles.header}>
      <View>
        <Text
          variant="headlineSmall"
          selectable
          accessibilityLabel={`Game code ${[...code].join(' ')}`}
        >
          {formatGameCode(code)}
        </Text>
        <Text variant="bodyMedium">
          {playerCount < maxPlayers
            ? `${playerCount} of ${maxPlayers} players. Share the code to invite.`
            : `${playerCount} players`}
        </Text>
      </View>
      <Button onPress={onLeave}>Home</Button>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
