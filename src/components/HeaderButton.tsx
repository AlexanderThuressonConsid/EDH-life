import type { ImageSourcePropType } from 'react-native';
import { IconButton } from 'react-native-paper';

import { useAppTheme } from '@/theme/theme';

interface HeaderButtonProps {
  /** White on transparent. It takes its colour from the theme. */
  icon: ImageSourcePropType;
  label: string;
  onPress: () => void;
}

export function HeaderButton({ icon, label, onPress }: HeaderButtonProps) {
  const { colors, minTouchSize } = useAppTheme();

  return (
    <IconButton
      icon={icon}
      iconColor={colors.primary}
      accessibilityLabel={label}
      onPress={onPress}
      style={{ margin: 0, width: minTouchSize, height: minTouchSize }}
    />
  );
}
