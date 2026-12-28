import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, screen, userEvent, waitFor } from '@testing-library/react-native';
import { useKeepAwake } from 'expo-keep-awake';
import { router } from 'expo-router';

import GameScreen from '@/app/game/[code]';
import { findLatestGame, saveGame } from '@/session/savedGames';

import { createFakeSync, exampleGame, renderScreen } from './fakes';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('expo-keep-awake', () => ({ useKeepAwake: jest.fn() }));
jest.mock('expo-router', () => ({
  router: { dismissTo: jest.fn() },
  useLocalSearchParams: () => ({ code: 'ABC234' }),
}));

const button = (name: string) => screen.getByRole('button', { name });

async function openGame() {
  const fake = createFakeSync();
  await renderScreen(<GameScreen />, fake.sync);
  await act(async () => fake.reportGame(exampleGame));
  return fake;
}

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
});

describe('GameScreen', () => {
  it('shows the code and every seated player, and keeps the screen awake', async () => {
    await openGame();

    expect(screen.getByText('ABC 234')).toBeOnTheScreen();
    expect(screen.getByText(/^2 of 4 players/)).toBeOnTheScreen();
    expect(screen.getByLabelText('Anna has 40 life')).toBeOnTheScreen();
    expect(screen.getByLabelText('Bo has 33 life')).toBeOnTheScreen();
    expect(screen.getAllByRole('button', { name: /life for/ })).toHaveLength(4);
    expect(useKeepAwake).toHaveBeenCalled();
  });

  it('updates when the shared game changes', async () => {
    const { reportGame } = await openGame();
    await act(async () =>
      reportGame({ ...exampleGame, life: { ...exampleGame.life, 1: -2 } }),
    );
    expect(screen.getByLabelText('Bo has -2 life')).toBeOnTheScreen();
  });

  it('sends changes, not totals, for any player', async () => {
    const { sync } = await openGame();

    await userEvent.press(button('Lower life for Anna'));
    await userEvent.press(button('Raise life for Bo'));
    expect(sync.changeLife.mock.calls).toEqual([
      ['ABC234', 0, -1],
      ['ABC234', 1, 1],
    ]);
  });

  it('changes life by five on a long press', async () => {
    const { sync } = await openGame();
    await userEvent.longPress(button('Lower life for Bo'));
    expect(sync.changeLife.mock.calls).toEqual([['ABC234', 1, -5]]);
  });

  it('tells the player when a change is refused', async () => {
    const { sync } = await openGame();
    sync.changeLife.mockRejectedValue(new Error('PERMISSION_DENIED'));
    await fireEvent.press(button('Raise life for Anna'));
    expect(await screen.findByText('That change could not be saved.')).toBeOnTheScreen();
  });

  it('warns about a lost connection after a moment, until it returns', async () => {
    jest.useFakeTimers();
    try {
      const { reportConnection } = await openGame();
      await act(async () => reportConnection(false));
      expect(screen.queryByText(/^Offline/)).toBeNull();
      await act(async () => jest.advanceTimersByTime(2000));
      expect(screen.getByText(/^Offline/)).toBeOnTheScreen();
      await act(async () => reportConnection(true));
      expect(screen.queryByText(/^Offline/)).toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });

  it('leads home and forgets the game when it has ended', async () => {
    await saveGame('ABC234');
    const { reportError } = await openGame();
    await act(async () => reportError());

    expect(screen.getByText(/^This game has ended/)).toBeOnTheScreen();
    await waitFor(async () => expect(await findLatestGame()).toBeNull());
    await userEvent.press(button('Home'));
    expect(router.dismissTo).toHaveBeenCalledWith('/');
  });

  it('does not show a game the player has no seat in', async () => {
    const fake = createFakeSync();
    fake.sync.signIn.mockResolvedValue('outsider');
    await renderScreen(<GameScreen />, fake.sync);
    await act(async () => fake.reportGame(exampleGame));

    expect(screen.getByText(/you are not in it/)).toBeOnTheScreen();
    expect(screen.queryByText('ABC 234')).toBeNull();
  });
});
