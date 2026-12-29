import { ScrollView } from 'react-native';
import { Button, HelperText, List, Text } from 'react-native-paper';

import type { Player } from '@/game/types';
import { useAppTheme } from '@/theme/theme';

interface SeatPickerProps {
  seats: (Player | null)[];
  isClaiming: boolean;
  error: string | null;
  onClaim: (seat: number) => void;
}

export function SeatPicker({ seats, isClaiming, error, onClaim }: SeatPickerProps) {
  const { colors, spacing, roundness } = useAppTheme();

  return (
    <ScrollView contentContainerStyle={{ gap: spacing.small }}>
      <Text variant="titleLarge" accessibilityRole="header">
        {seats.includes(null) ? 'Choose your seat' : 'All seats are taken'}
      </Text>
      {seats.map((player, seat) => (
        <List.Item
          key={seat}
          title={player?.name ?? 'Open seat'}
          description={`Seat ${seat + 1}`}
          style={{ backgroundColor: colors.surfaceVariant, borderRadius: roundness * 4 }}
          right={() =>
            !player && (
              <Button
                mode="contained"
                disabled={isClaiming}
                accessibilityLabel={`Claim seat ${seat + 1}`}
                onPress={() => onClaim(seat)}
              >
                Claim
              </Button>
            )
          }
        />
      ))}
      <HelperText type="error" visible={error !== null} accessibilityLiveRegion="polite">
        {error}
      </HelperText>
    </ScrollView>
  );
}
