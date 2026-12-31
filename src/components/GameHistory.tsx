import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Button, Dialog, Portal, Text } from 'react-native-paper';

import type { HistoryEntry } from '@/game/history';
import type { Game } from '@/game/types';
import { useAppTheme } from '@/theme/theme';

import historyIcon from '../../assets/icons/history.png';
import { COMMANDER_SYMBOL } from './CommanderDamageBadge';
import { HeaderButton } from './HeaderButton';

interface GameHistoryProps {
  seats: Game['seats'];
  /** Oldest first. */
  entries: HistoryEntry[];
}

/** Lists changes to life and commander damage since the game or the rematch began. */
export function GameHistory({ seats, entries }: GameHistoryProps) {
  const { spacing } = useAppTheme();
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);
  const nameOf = (seat: number) => seats[seat]?.name ?? '';

  return (
    <>
      <HeaderButton icon={historyIcon} label="History" onPress={() => setIsOpen(true)} />
      <Portal>
        <Dialog visible={isOpen} onDismiss={close} style={styles.dialog}>
          <Dialog.Title>History</Dialog.Title>
          <Dialog.ScrollArea style={styles.list}>
            <ScrollView contentContainerStyle={{ paddingVertical: spacing.medium, gap: spacing.medium }}>
              {entries.length === 0 && <Text variant="bodyMedium">No changes yet.</Text>}
              {[...entries].reverse().map((entry) => (
                <HistoryRow
                  key={`${entry.startedAt}-${entry.seat}`}
                  entry={entry}
                  nameOf={nameOf}
                />
              ))}
            </ScrollView>
          </Dialog.ScrollArea>
          <Dialog.Actions>
            <Button onPress={close}>Close</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </>
  );
}

interface HistoryRowProps {
  entry: HistoryEntry;
  nameOf: (seat: number) => string;
}

function HistoryRow({ entry, nameOf }: HistoryRowProps) {
  const { colors, spacing } = useAppTheme();
  const { seat, lifeChange, life, commanderDamage, startedAt } = entry;

  return (
    <View style={[styles.row, { gap: spacing.medium }]}>
      <Text variant="bodySmall" style={[styles.numbers, { color: colors.onSurfaceVariant }]}>
        {formatTime(startedAt)}
      </Text>
      <View style={styles.details}>
        <Text variant="titleMedium" numberOfLines={1}>
          {nameOf(seat)}
        </Text>
        {commanderDamage.map(
          (amount, attacker) =>
            amount !== 0 && (
              <Text key={attacker} variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
                {`${COMMANDER_SYMBOL} ${formatDamage(amount)} from ${nameOf(attacker)}`}
              </Text>
            ),
        )}
      </View>
      <Text variant="titleMedium" style={styles.numbers}>
        {`${formatChange(lifeChange)} → ${life}`}
      </Text>
    </View>
  );
}

const formatDamage = (amount: number) => (amount < 0 ? `−${-amount}` : `${amount}`);

function formatChange(change: number): string {
  if (change === 0) return '0';
  return change < 0 ? `−${-change}` : `+${change}`;
}

function formatTime(time: number): string {
  const date = new Date(time);
  return [date.getHours(), date.getMinutes()]
    .map((part) => String(part).padStart(2, '0'))
    .join(':');
}

const styles = StyleSheet.create({
  dialog: { maxHeight: '80%' },
  list: { flexShrink: 1 },
  row: { flexDirection: 'row', alignItems: 'baseline' },
  details: { flex: 1 },
  numbers: { fontVariant: ['tabular-nums'] },
});
