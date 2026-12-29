import AsyncStorage from '@react-native-async-storage/async-storage';
import { screen, userEvent, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import HomeScreen from '@/app/index';
import { GAME_DURATION_MS } from '@/game/constants';
import { findLatestGame, saveGame } from '@/session/savedGames';
import { GameSyncError } from '@/sync/GameSync';
import { darkTheme, lightTheme, themeFor } from '@/theme/theme';

import { createFakeSync, renderScreen } from './fakes';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  useFocusEffect: jest.requireActual('react').useEffect,
}));

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const gameRoute = (code: string) => ({ pathname: '/game/[code]', params: { code } });

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
});

afterEach(() => jest.restoreAllMocks());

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
    await renderScreen(<HomeScreen />, createFakeSync().sync, theme);

    expect(screen.getByRole('header', { name: 'EDH-life' })).toHaveStyle({
      color: theme.colors.onSurface,
    });
  });

  it('creates a game once a name is given, and remembers it', async () => {
    const { sync } = createFakeSync();
    await renderScreen(<HomeScreen />, sync);
    expect(button('Create game')).toBeDisabled();

    await userEvent.type(screen.getByLabelText('Your name'), ' Anna ');
    await userEvent.press(button('Create game'));

    expect(sync.createGame).toHaveBeenCalledWith('Anna', 4);
    await waitFor(() => expect(router.push).toHaveBeenCalledWith(gameRoute('ABC234')));
    expect(await findLatestGame()).toBe('ABC234');
  });

  it('creates a game for the chosen number of players', async () => {
    const { sync } = createFakeSync();
    await renderScreen(<HomeScreen />, sync);

    await userEvent.type(screen.getByLabelText('Your name'), 'Anna');
    await userEvent.press(button('6 players'));
    await userEvent.press(button('Create game'));
    expect(sync.createGame).toHaveBeenCalledWith('Anna', 6);
  });

  it('finds a game with a typed code, and lets the player choose a seat', async () => {
    const { sync } = createFakeSync();
    await renderScreen(<HomeScreen />, sync);

    await userEvent.type(screen.getByLabelText('Your name'), 'Bo');
    expect(button('Join game')).toBeDisabled();
    await userEvent.type(screen.getByLabelText('Game code'), 'xyz 789');
    await userEvent.press(button('Join game'));

    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith({
        pathname: '/game/[code]',
        params: { code: 'XYZ789', name: 'Bo' },
      }),
    );
    expect(sync.findOwnSeat).toHaveBeenCalledWith('XYZ789');
    expect(await findLatestGame()).toBeNull();
  });

  it('takes a returning player straight to their seat', async () => {
    const { sync } = createFakeSync();
    sync.findOwnSeat.mockResolvedValue(0);
    await renderScreen(<HomeScreen />, sync);

    await userEvent.type(screen.getByLabelText('Your name'), 'Bo');
    await userEvent.type(screen.getByLabelText('Game code'), 'XYZ789');
    await userEvent.press(button('Join game'));

    await waitFor(() => expect(router.push).toHaveBeenCalledWith(gameRoute('XYZ789')));
    expect(await findLatestGame()).toBe('XYZ789');
  });

  it('explains why a game could not be joined', async () => {
    const { sync } = createFakeSync();
    sync.findOwnSeat.mockRejectedValue(new GameSyncError('gameFull'));
    await renderScreen(<HomeScreen />, sync);

    await userEvent.type(screen.getByLabelText('Your name'), 'Bo');
    await userEvent.type(screen.getByLabelText('Game code'), 'XYZ789');
    await userEvent.press(button('Join game'));

    expect(await screen.findByText('That game is full.')).toBeOnTheScreen();
    expect(router.push).not.toHaveBeenCalled();
    expect(button('Join game')).toBeEnabled();
  });

  it('offers to return to the latest game', async () => {
    await saveGame('XYZ789');
    await saveGame('ABC234');
    await renderScreen(<HomeScreen />, createFakeSync().sync);

    await userEvent.press(await screen.findByRole('button', { name: 'Return to game ABC 234' }));
    expect(router.push).toHaveBeenCalledWith(gameRoute('ABC234'));
  });

  it('removes expired games and does not offer them', async () => {
    const { sync } = createFakeSync();
    await saveGame('ABC234');
    const later = Date.now() + GAME_DURATION_MS + 1000;
    jest.spyOn(Date, 'now').mockReturnValue(later);
    await renderScreen(<HomeScreen />, sync);

    await waitFor(() => expect(sync.removeExpiredGame).toHaveBeenCalledWith('ABC234'));
    expect(screen.queryByRole('button', { name: /Return to game/ })).toBeNull();
    await waitFor(async () => expect(await AsyncStorage.getItem('savedGames')).toBe('[]'));
  });
});
