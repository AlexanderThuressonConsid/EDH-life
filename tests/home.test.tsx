import { render, screen } from '@testing-library/react-native';
import { PaperProvider } from 'react-native-paper';

import HomeScreen from '@/app/index';
import { darkTheme, lightTheme, themeFor } from '@/theme/theme';

describe('themeFor', () => {
  it('follows the phone setting and falls back to light', () => {
    expect(themeFor('dark')).toBe(darkTheme);
    expect(themeFor('light')).toBe(lightTheme);
    expect(themeFor(null)).toBe(lightTheme);
  });
});

describe('HomeScreen', () => {
  it.each([
    ['light', lightTheme],
    ['dark', darkTheme],
  ])('shows readable text in %s mode', async (_name, theme) => {
    await render(
      <PaperProvider theme={theme}>
        <HomeScreen />
      </PaperProvider>,
    );

    expect(screen.getByRole('header', { name: 'EDH-life' })).toHaveStyle({
      color: theme.colors.onSurface,
    });
  });
});
