import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import type { DieSide } from '@/game/dice';
import { useAppTheme } from '@/theme/theme';

const SIZE = 160;
const PIP_SIZE = 28;

/** Which places in a grid of three by three have a pip. */
const PIPS: Record<number, number[]> = {
  1: [4],
  2: [2, 6],
  3: [2, 4, 6],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};
/** The second character asks for plain text instead of a colour emoji. */
const SYMBOLS = { planeswalk: '\u279C\uFE0E', chaos: '\u273A\uFE0E', blank: '' } as const;

/** Draws one side of a die. */
export function DieFace({ side }: { side: DieSide }) {
  const { colors, spacing } = useAppTheme();
  const isNumber = typeof side === 'number';
  const color = isNumber ? colors.onPrimary : colors.onTertiary;

  return (
    <View
      style={[
        styles.face,
        {
          padding: spacing.medium,
          backgroundColor: isNumber ? colors.primary : colors.tertiary,
        },
      ]}
    >
      {isNumber ? (
        Array.from({ length: 9 }, (_, place) => (
          <View key={place} style={styles.place}>
            {PIPS[side].includes(place) && (
              <View style={[styles.pip, { backgroundColor: color }]} />
            )}
          </View>
        ))
      ) : (
        <Text maxFontSizeMultiplier={1} style={[styles.symbol, { color }]}>
          {SYMBOLS[side]}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  face: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 6,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
  },
  place: { width: '33.3%', height: '33.3%', alignItems: 'center', justifyContent: 'center' },
  pip: { width: PIP_SIZE, height: PIP_SIZE, borderRadius: PIP_SIZE / 2 },
  symbol: { fontSize: SIZE * 0.6, lineHeight: SIZE * 0.75 },
});
