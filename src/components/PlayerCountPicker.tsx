import { View } from 'react-native';
import { SegmentedButtons, Text } from 'react-native-paper';

import { PLAYER_COUNTS } from '@/game/constants';
import type { PlayerCount } from '@/game/types';
import { useAppTheme } from '@/theme/theme';

interface PlayerCountPickerProps {
  value: PlayerCount;
  disabled: boolean;
  onChange: (playerCount: PlayerCount) => void;
}

export function PlayerCountPicker({ value, disabled, onChange }: PlayerCountPickerProps) {
  const { spacing } = useAppTheme();

  return (
    <View style={{ gap: spacing.small }}>
      <Text variant="bodyLarge">Number of players</Text>
      <SegmentedButtons
        value={String(value)}
        onValueChange={(selected) => {
          const playerCount = PLAYER_COUNTS.find((count) => String(count) === selected);
          if (playerCount) onChange(playerCount);
        }}
        buttons={PLAYER_COUNTS.map((count) => ({
          value: String(count),
          label: String(count),
          accessibilityLabel: `${count} players`,
          disabled,
          // The default minimum width does not fit five buttons on a small phone.
          style: { minWidth: 0 },
        }))}
      />
    </View>
  );
}
