import { useState } from 'react';
import { View } from 'react-native';
import { Button, Divider, HelperText, TextInput } from 'react-native-paper';

import { parseGameCode } from '@/game/code';
import { DEFAULT_PLAYER_COUNT, MAX_PLAYER_NAME_LENGTH } from '@/game/constants';
import { parsePlayerName } from '@/game/playerName';
import type { PlayerCount } from '@/game/types';
import { useAppTheme } from '@/theme/theme';

import { PlayerCountPicker } from './PlayerCountPicker';

interface StartGameFormProps {
  isStarting: boolean;
  error: string | null;
  onCreate: (playerName: string, playerCount: PlayerCount) => void;
  onJoin: (code: string, playerName: string) => void;
}

/** Creating and joining share one form, since both need the player's name. */
export function StartGameForm({ isStarting, error, onCreate, onJoin }: StartGameFormProps) {
  const { spacing } = useAppTheme();
  const [nameInput, setNameInput] = useState('');
  const [playerCount, setPlayerCount] = useState<PlayerCount>(DEFAULT_PLAYER_COUNT);
  const [codeInput, setCodeInput] = useState('');
  const playerName = parsePlayerName(nameInput);
  const code = parseGameCode(codeInput);

  return (
    <View style={{ gap: spacing.medium }}>
      <TextInput
        mode="outlined"
        label="Your name"
        accessibilityLabel="Your name"
        value={nameInput}
        onChangeText={setNameInput}
        maxLength={MAX_PLAYER_NAME_LENGTH}
        autoCorrect={false}
        disabled={isStarting}
      />
      <PlayerCountPicker value={playerCount} disabled={isStarting} onChange={setPlayerCount} />
      <Button
        mode="contained"
        disabled={!playerName || isStarting}
        onPress={() => playerName && onCreate(playerName, playerCount)}
      >
        Create game
      </Button>
      <Divider />
      <TextInput
        mode="outlined"
        label="Game code"
        accessibilityLabel="Game code"
        value={codeInput}
        onChangeText={setCodeInput}
        autoCapitalize="characters"
        autoCorrect={false}
        autoComplete="off"
        disabled={isStarting}
      />
      <Button
        mode="contained-tonal"
        disabled={!playerName || !code || isStarting}
        onPress={() => playerName && code && onJoin(code, playerName)}
      >
        Join game
      </Button>
      <HelperText type="error" visible={error !== null} accessibilityLiveRegion="polite">
        {error}
      </HelperText>
    </View>
  );
}
