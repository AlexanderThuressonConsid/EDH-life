import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { formatGameCode } from '@/game/code';

import homeIcon from '../../assets/icons/home.png';
import { HeaderButton } from './HeaderButton';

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
        <HeaderButton icon={homeIcon} label="Home" onPress={onLeave} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  actions: { flexDirection: 'row' },
});
