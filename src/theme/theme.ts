import type { ColorSchemeName } from 'react-native';
import { MD3DarkTheme, MD3LightTheme, useTheme } from 'react-native-paper';

const spacing = { small: 8, medium: 16, large: 24 } as const;

export const lightTheme = { ...MD3LightTheme, spacing };
export const darkTheme = { ...MD3DarkTheme, spacing };

export type AppTheme = typeof lightTheme;

export function themeFor(colorScheme: ColorSchemeName | null): AppTheme {
  return colorScheme === 'dark' ? darkTheme : lightTheme;
}

export const useAppTheme = () => useTheme<AppTheme>();
