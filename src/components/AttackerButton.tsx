import { Pressable, StyleSheet } from 'react-native';

interface AttackerButtonProps {
  playerName: string;
  isSelected: boolean;
  onPress: () => void;
}

/** Covers a whole panel, so the player can be picked as the source of commander damage. */
export function AttackerButton({ playerName, isSelected, onPress }: AttackerButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Take commander damage from ${playerName}`}
      accessibilityState={{ selected: isSelected }}
      onPress={onPress}
      style={StyleSheet.absoluteFill}
    />
  );
}
