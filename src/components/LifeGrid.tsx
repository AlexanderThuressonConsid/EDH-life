import { StyleSheet, View } from 'react-native';

import { SEAT_INDEXES } from '@/game/constants';
import type { Game, SeatIndex } from '@/game/types';
import { useAppTheme } from '@/theme/theme';

import { LifePanel } from './LifePanel';

interface LifeGridProps {
  game: Game;
  ownSeat: SeatIndex;
  onChangeLife: (seat: SeatIndex, change: number) => void;
}

/** Shows the other players first and the phone's owner largest, closest to their thumb. */
export function LifeGrid({ game, ownSeat, onChangeLife }: LifeGridProps) {
  const { spacing } = useAppTheme();
  const seats = [...SEAT_INDEXES.filter((seat) => seat !== ownSeat), ownSeat];

  return (
    <View style={[styles.grid, { gap: spacing.small }]}>
      {seats.map((seat) => {
        const player = game.seats[seat];
        return (
          player && (
            <LifePanel
              key={seat}
              name={player.name}
              life={game.life[seat]}
              isOwn={seat === ownSeat}
              onChange={(change) => onChangeLife(seat, change)}
            />
          )
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flex: 1 },
});
