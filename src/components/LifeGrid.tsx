import { StyleSheet, View } from 'react-native';

import { findStartingSeat, isOut } from '@/game/status';
import type { Game, Player } from '@/game/types';
import { useCommanderMode } from '@/hooks/useCommanderMode';
import { useAppTheme } from '@/theme/theme';

import { AttackerButton } from './AttackerButton';
import { Badge } from './Badge';
import { CommanderButton } from './CommanderButton';
import { CommanderDamageBadge } from './CommanderDamageBadge';
import { FadeOut } from './FadeOut';
import { LifePanel } from './LifePanel';
import { OpenSeatPanel } from './OpenSeatPanel';

/** With more opponents than this, full-width panels would be too low to read. */
const MAX_FULL_WIDTH_OPPONENTS = 3;
const STARTING_BADGE_MS = 8000;

interface LifeGridProps {
  game: Game;
  ownSeat: number;
  onChangeLife: (seat: number, change: number) => void;
  /** The phone's owner takes damage from the attacker's commander. Negative damage undoes it. */
  onCommanderDamage: (attacker: number, damage: number) => void;
}

/** Shows the other players first and the phone's owner largest, closest to their thumb. */
export function LifeGrid({ game, ownSeat, onChangeLife, onCommanderDamage }: LifeGridProps) {
  const { spacing } = useAppTheme();
  const { isActive, attacker, toggle, chooseAttacker } = useCommanderMode();
  const otherSeats = game.seats.map((_, seat) => seat).filter((seat) => seat !== ownSeat);
  const columns = otherSeats.length > MAX_FULL_WIDTH_OPPONENTS ? 2 : 1;
  const damageTaken = game.commanderDamage[ownSeat];
  const startingSeat = findStartingSeat(game);

  const renderStartingBadge = (seat: number) =>
    seat === startingSeat && (
      // The key starts it again when another starting player is picked.
      <FadeOut key={game.startingPlayer?.rolledAt} steadyMs={STARTING_BADGE_MS}>
        <Badge label="1st" accessibilityLabel={`${game.seats[seat]?.name} goes first`} />
      </FadeOut>
    );

  const renderOpponent = (seat: number, player: Player) => (
    <LifePanel
      key={seat}
      name={player.name}
      life={game.life[seat]}
      isOwn={false}
      isNarrow={columns > 1}
      isHighlighted={isActive && (attacker === null || attacker === seat)}
      isDimmed={isActive ? attacker !== null && attacker !== seat : isOut(game, seat)}
      badge={
        <>
          {renderStartingBadge(seat)}
          {damageTaken[seat] > 0 && (
            <CommanderDamageBadge attackerName={player.name} damage={damageTaken[seat]} />
          )}
        </>
      }
      onChange={isActive ? undefined : (change) => onChangeLife(seat, change)}
    >
      {isActive && (
        <AttackerButton
          playerName={player.name}
          isSelected={attacker === seat}
          onPress={() => chooseAttacker(seat)}
        />
      )}
    </LifePanel>
  );

  const changeOwnLife = (change: number) => {
    if (attacker === null) onChangeLife(ownSeat, change);
    // Raising life undoes damage, so there must be some left to undo.
    else if (change < 0 || damageTaken[attacker] > 0) onCommanderDamage(attacker, -change);
  };

  const commanderNote =
    attacker === null
      ? 'Who dealt commander damage?'
      : `Commander damage from ${game.seats[attacker]?.name}`;

  return (
    <View style={[styles.grid, { gap: spacing.small }]}>
      {toRows(otherSeats, columns).map((row) => (
        <View key={row[0]} style={[styles.row, { gap: spacing.small }]}>
          {row.map((seat) => {
            const player = game.seats[seat];
            return player ? renderOpponent(seat, player) : <OpenSeatPanel key={seat} />;
          })}
        </View>
      ))}
      <View style={styles.ownRow}>
        <LifePanel
          name={game.seats[ownSeat]?.name ?? ''}
          life={game.life[ownSeat]}
          isOwn
          isNarrow={false}
          isDimmed={isOut(game, ownSeat)}
          badge={renderStartingBadge(ownSeat)}
          note={isActive ? commanderNote : null}
          onChange={isActive && attacker === null ? undefined : changeOwnLife}
        >
          <CommanderButton isActive={isActive} onPress={toggle} />
        </LifePanel>
      </View>
    </View>
  );
}

function toRows(seats: number[], columns: number): number[][] {
  const rowCount = Math.ceil(seats.length / columns);
  return Array.from({ length: rowCount }, (_, row) =>
    seats.slice(row * columns, (row + 1) * columns),
  );
}

const styles = StyleSheet.create({
  grid: { flex: 1 },
  row: { flex: 1, flexDirection: 'row' },
  ownRow: { flex: 3, flexDirection: 'row' },
});
