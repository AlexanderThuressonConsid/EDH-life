import type { ColorSchemeName } from 'react-native';
import { MD3DarkTheme, MD3LightTheme, useTheme } from 'react-native-paper';

const layout = {
  spacing: { small: 8, medium: 16, large: 24 },
  /** Life totals must be readable from across a table. */
  lifeFontSize: { small: 56, large: 128 },
  minTouchSize: 48,
  maxFormWidth: 480,
} as const;

export const lightTheme = { ...MD3LightTheme, ...layout };
export const darkTheme = { ...MD3DarkTheme, ...layout };

export type AppTheme = typeof lightTheme;

export function themeFor(colorScheme: ColorSchemeName | null): AppTheme {
  return colorScheme === 'dark' ? darkTheme : lightTheme;
}

export const useAppTheme = () => useTheme<AppTheme>();
