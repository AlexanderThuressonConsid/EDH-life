import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, screen, userEvent, waitFor } from '@testing-library/react-native';
import { useKeepAwake } from 'expo-keep-awake';
import { router, useLocalSearchParams } from 'expo-router';

import GameScreen from '@/app/game/[code]';
import { HOLD_REPEAT_MS } from '@/game/constants';
import type { Game } from '@/game/types';
import { findLatestGame, saveGame } from '@/session/savedGames';
import { GameSyncError } from '@/sync/GameSync';
import { lightTheme } from '@/theme/theme';

import { createFakeSync, exampleGame, noCommanderDamage, renderScreen } from './fakes';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('expo-keep-awake', () => ({ useKeepAwake: jest.fn() }));
jest.mock('expo-router', () => ({
  router: { dismissTo: jest.fn() },
  useLocalSearchParams: jest.fn(),
}));

const button = (name: string) => screen.getByRole('button', { name });

async function openGame(game: Game = exampleGame, playerId?: string) {
  const fake = createFakeSync();
  if (playerId) fake.sync.signIn.mockResolvedValue(playerId);
  await renderScreen(<GameScreen />, fake.sync);
  await act(async () => fake.reportGame(game));
  return fake;
}

beforeEach(async () => {
  jest.clearAllMocks();
  jest.mocked(useLocalSearchParams).mockReturnValue({ code: 'ABC234' });
  await AsyncStorage.clear();
});

describe('GameScreen', () => {
  it('shows the code and every seated player, and keeps the screen awake', async () => {
    await openGame();

    expect(screen.getByText('ABC 234')).toBeOnTheScreen();
    expect(screen.getByLabelText('Anna has 40 life')).toBeOnTheScreen();
    expect(screen.getByLabelText('Bo has 33 life')).toBeOnTheScreen();
    expect(screen.getAllByRole('button', { name: /life for/ })).toHaveLength(4);
    expect(screen.getAllByText('Open seat')).toHaveLength(2);
    expect(useKeepAwake).toHaveBeenCalled();
  });

  it('updates when the shared game changes', async () => {
    const { reportGame } = await openGame();
    await act(async () =>
      reportGame({ ...exampleGame, life: [40, -2, 40, 40] }),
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

  it('changes life by one eight times a second while held, until released', async () => {
    jest.useFakeTimers();
    try {
      const { sync } = await openGame();
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      await user.longPress(button('Lower life for Bo'), { duration: 1700 });
      expect(sync.changeLife.mock.calls).toEqual(Array(11).fill(['ABC234', 1, -1]));

      await act(async () => jest.advanceTimersByTime(3000));
      expect(sync.changeLife).toHaveBeenCalledTimes(11);
    } finally {
      jest.useRealTimers();
    }
  });

  it('counts a slow tap only once', async () => {
    jest.useFakeTimers();
    try {
      const { sync } = await openGame();
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      await user.longPress(button('Raise life for Bo'), { duration: 450 });
      expect(sync.changeLife.mock.calls).toEqual([['ABC234', 1, 1]]);
    } finally {
      jest.useRealTimers();
    }
  });

  it('stops changing life if the game ends while a button is held', async () => {
    jest.useFakeTimers();
    try {
      const { sync, reportError } = await openGame();
      await fireEvent(button('Raise life for Anna'), 'longPress');
      await act(async () => reportError());
      await act(async () => jest.advanceTimersByTime(3000));
      expect(sync.changeLife).toHaveBeenCalledTimes(1);
    } finally {
      jest.useRealTimers();
    }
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

  it('shows all six players', async () => {
    const names = ['Bo', 'Cy', 'Anna', 'Di', 'Eli', 'Fia'];
    await openGame({
      ...exampleGame,
      seats: names.map((name) => ({ id: name.toLowerCase(), name })),
      life: names.map((_, seat) => 30 + seat),
      commanderDamage: noCommanderDamage(6),
    });
    names.forEach((name, seat) =>
      expect(screen.getByLabelText(`${name} has ${30 + seat} life`)).toBeOnTheScreen(),
    );
  });

  it('does not show a game to someone without a seat or a name', async () => {
    await openGame(exampleGame, 'outsider');
    expect(screen.getByText(/you are not in it/)).toBeOnTheScreen();
    expect(screen.queryByText('ABC 234')).toBeNull();
  });
});

describe('commander damage', () => {
  const threePlayers: Game = {
    ...exampleGame,
    seats: [...exampleGame.seats.slice(0, 2), { id: 'cy', name: 'Cy' }, null],
  };
  const withDamageFromBo = (damage: number): Game => ({
    ...threePlayers,
    commanderDamage: [[0, damage, 0, 0], ...noCommanderDamage(4).slice(1)],
  });
  const attackerButtons = () =>
    screen.queryAllByRole('button', { name: /^Take commander damage from/ });

  it('lowers life and records the damage from the chosen player', async () => {
    const { sync } = await openGame(threePlayers);
    await userEvent.press(button('Commander damage'));
    expect(attackerButtons()).toHaveLength(2);
    expect(screen.queryByRole('button', { name: /life for/ })).toBeNull();

    await userEvent.press(button('Take commander damage from Bo'));
    expect(screen.getByText('Commander damage from Bo')).toBeOnTheScreen();
    expect(button('Take commander damage from Bo')).toBeSelected();
    expect(button('Take commander damage from Cy')).not.toBeSelected();

    await userEvent.press(button('Lower life for Anna'));
    expect(sync.takeCommanderDamage.mock.calls).toEqual([['ABC234', { own: 0, attacker: 1 }, 1]]);
    expect(sync.changeLife).not.toHaveBeenCalled();
  });

  it('goes back to normal life changes when turned off', async () => {
    const { sync } = await openGame(threePlayers);
    await userEvent.press(button('Commander damage'));
    await userEvent.press(button('Take commander damage from Bo'));
    await userEvent.press(button('Commander damage'));
    expect(attackerButtons()).toHaveLength(0);

    await userEvent.press(button('Lower life for Anna'));
    expect(sync.changeLife.mock.calls).toEqual([['ABC234', 0, -1]]);
    expect(sync.takeCommanderDamage).not.toHaveBeenCalled();
  });

  it('undoes damage, but stops at zero even while held', async () => {
    jest.useFakeTimers();
    try {
      const { sync, reportGame } = await openGame(withDamageFromBo(2));
      let damage = 2;
      sync.takeCommanderDamage.mockImplementation(async (_code, _seats, change) => {
        damage += change;
        reportGame(withDamageFromBo(damage));
      });
      await fireEvent.press(button('Commander damage'));
      await fireEvent.press(button('Take commander damage from Bo'));
      await fireEvent(button('Raise life for Anna'), 'longPress');
      // Step by step, so the screen is redrawn between the changes like on a phone.
      for (let step = 0; step < 5; step++) {
        await act(async () => jest.advanceTimersByTime(HOLD_REPEAT_MS));
      }
      expect(damage).toBe(0);
      expect(sync.changeLife).not.toHaveBeenCalled();
    } finally {
      jest.useRealTimers();
    }
  });

  it('shows only damage that has been taken, and marks a lethal amount', async () => {
    const { reportGame } = await openGame(withDamageFromBo(20));
    const badge = (damage: number) =>
      screen.getByLabelText(`${damage} commander damage from Bo`);
    expect(badge(20)).toHaveStyle({ color: lightTheme.colors.onSurface });
    expect(screen.queryByLabelText(/commander damage from Cy/)).toBeNull();

    await act(async () => reportGame(withDamageFromBo(21)));
    expect(badge(21)).toHaveStyle({ color: lightTheme.colors.onError });
  });
});

describe('recent changes', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  const withBoLife = (life: number): Game => ({ ...exampleGame, life: [40, life, 40, 40] });

  it('adds up quick changes and hides them after a while', async () => {
    const { reportGame } = await openGame();
    expect(screen.queryByLabelText(/changed by/)).toBeNull();

    await act(async () => reportGame(withBoLife(30)));
    await act(async () => jest.advanceTimersByTime(1500));
    await act(async () => reportGame(withBoLife(26)));
    expect(screen.getByLabelText('Bo changed by -7')).toHaveTextContent('−7');
    expect(screen.queryByLabelText(/Anna changed by/)).toBeNull();

    await act(async () => jest.advanceTimersByTime(2000));
    expect(screen.getByLabelText('Bo changed by -7')).toBeOnTheScreen();
    await act(async () => jest.advanceTimersByTime(500));
    expect(screen.queryByLabelText(/changed by/)).toBeNull();
  });

  it('counts the first change when the game has been open for a while', async () => {
    const { reportGame } = await openGame();
    await act(async () => jest.advanceTimersByTime(5000));
    await act(async () => reportGame(withBoLife(30)));
    expect(screen.getByLabelText('Bo changed by -3')).toBeOnTheScreen();
    await act(async () => reportGame(withBoLife(29)));
    expect(screen.getByLabelText('Bo changed by -4')).toBeOnTheScreen();
  });

  it('announces a rematch instead of showing it as changes', async () => {
    const { reportGame } = await openGame();
    await act(async () => reportGame({ ...withBoLife(40), round: 1 }));
    expect(screen.getByText('New game. All totals are reset.')).toBeOnTheScreen();
    expect(screen.queryByLabelText(/changed by/)).toBeNull();
  });
});

describe('history', () => {
  const fresh: Game = { ...exampleGame, life: [40, 40, 40, 40] };
  const hit: Game = {
    ...fresh,
    life: [33, 40, 40, 40],
    commanderDamage: [[0, 7, 0, 0], ...noCommanderDamage(4).slice(1)],
  };

  it('lists life and commander damage, and is cleared by a rematch', async () => {
    const { reportGame } = await openGame(fresh);
    await userEvent.press(button('History'));
    expect(screen.getByText('No changes yet.')).toBeOnTheScreen();

    await act(async () => reportGame(hit));
    expect(screen.getByText('−7 → 33')).toBeOnTheScreen();
    expect(screen.getByText(/7 from Bo$/)).toBeOnTheScreen();

    await act(async () => reportGame({ ...fresh, round: 1 }));
    expect(screen.getByText('No changes yet.')).toBeOnTheScreen();
  });

  it('is still there after a restart, but not after the game has ended', async () => {
    const first = await openGame(fresh);
    await act(async () => first.reportGame(hit));
    await act(async () => first.reportGame({ ...hit, life: [33, 45, 40, 40] }));
    await screen.unmount();

    const { reportError } = await openGame({ ...hit, life: [33, 45, 40, 40] });
    await userEvent.press(button('History'));
    expect(screen.getByText('−7 → 33')).toBeOnTheScreen();
    expect(screen.getByText('+5 → 45')).toBeOnTheScreen();

    await act(async () => reportError());
    await waitFor(async () => expect(await AsyncStorage.getItem('history:ABC234')).toBeNull());
  });
});

describe('players who are out', () => {
  it('fades their panel but still lets their life be changed', async () => {
    const { sync } = await openGame({ ...exampleGame, life: [40, 0, 40, 40] });
    expect(screen.getByTestId('panel Bo')).toHaveStyle({ opacity: 0.5 });
    expect(screen.getByTestId('panel Anna')).toHaveStyle({ opacity: 1 });
    await userEvent.press(button('Raise life for Bo'));
    expect(sync.changeLife).toHaveBeenCalledWith('ABC234', 1, 1);
  });
});

describe('game options', () => {
  it('starts a rematch only after confirming', async () => {
    const { sync } = await openGame();
    await userEvent.press(button('Options'));
    await userEvent.press(button('Rematch'));
    expect(sync.startRematch).not.toHaveBeenCalled();
    await userEvent.press(button('Reset and start'));
    expect(sync.startRematch.mock.calls).toEqual([['ABC234', 4]]);
  });

  it('picks one of the seated players to go first', async () => {
    const { sync } = await openGame();
    await userEvent.press(button('Options'));
    await userEvent.press(button('Random starting player'));
    expect(sync.setStartingPlayer).toHaveBeenCalledTimes(1);
    expect([0, 1]).toContain(sync.setStartingPlayer.mock.calls[0][1]);
  });

  it('shows everyone who goes first', async () => {
    const fresh: Game = { ...exampleGame, life: [40, 40, 40, 40] };
    const { reportGame } = await openGame(fresh, 'bo');
    await act(async () => reportGame({ ...fresh, startingPlayer: { seat: 0, rolledAt: 1 } }));
    expect(screen.getByLabelText('Anna goes first')).toBeOnTheScreen();
    expect(screen.getByText('Anna goes first.')).toBeOnTheScreen();
  });

  it('fades out who goes first after a while, and shows it again for a new pick', async () => {
    jest.useFakeTimers();
    try {
      const fresh: Game = { ...exampleGame, life: [40, 40, 40, 40] };
      const { reportGame } = await openGame({ ...fresh, startingPlayer: { seat: 0, rolledAt: 1 } });
      await act(async () => jest.advanceTimersByTime(8000));
      expect(screen.getByText('1st')).toBeOnTheScreen();
      await act(async () => jest.advanceTimersByTime(1000));
      expect(screen.queryByText('1st')).toBeNull();

      await act(async () => reportGame({ ...fresh, startingPlayer: { seat: 0, rolledAt: 2 } }));
      expect(screen.getByText('1st')).toBeOnTheScreen();
    } finally {
      jest.useRealTimers();
    }
  });

  it('gives the other players only the dice', async () => {
    await openGame(exampleGame, 'bo');
    await userEvent.press(button('Options'));
    expect(button('Roll a d6')).toBeOnTheScreen();
    expect(button('Roll the planechase die')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Random starting player' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Rematch' })).toBeNull();
  });

  it.each([
    ['Roll a d6', 0.5, 'Rolled 4'],
    ['Roll the planechase die', 0, 'Planeswalk'],
    ['Roll the planechase die', 0.2, 'Chaos'],
    ['Roll the planechase die', 0.9, 'Blank: nothing happens'],
  ])('%s: shows the result once it lands, until tapped', async (option, random, result) => {
    jest.useFakeTimers();
    const randomMock = jest.spyOn(Math, 'random').mockReturnValue(random);
    try {
      await openGame();
      await fireEvent.press(button('Options'));
      await fireEvent.press(button(option));
      await act(async () => jest.advanceTimersByTime(1000));
      expect(screen.queryByText(result)).toBeNull();
      await act(async () => jest.advanceTimersByTime(200));
      expect(screen.getByText(result)).toBeOnTheScreen();

      await fireEvent.press(button('Remove the die'));
      expect(screen.queryByText(result)).toBeNull();
    } finally {
      randomMock.mockRestore();
      jest.useRealTimers();
    }
  });

  it('tells the creator when a rematch could not be started', async () => {
    const { sync } = await openGame();
    sync.startRematch.mockRejectedValue(new GameSyncError('offline'));
    await userEvent.press(button('Options'));
    await userEvent.press(button('Rematch'));
    await userEvent.press(button('Reset and start'));
    expect(await screen.findByText('That change could not be saved.')).toBeOnTheScreen();
  });
});

describe('choosing a seat', () => {
  beforeEach(() =>
    jest.mocked(useLocalSearchParams).mockReturnValue({ code: 'ABC234', name: 'Cy' }),
  );

  it('offers only the free seats, and shows the game once one is claimed', async () => {
    const { sync, reportGame } = await openGame(exampleGame, 'cy');
    expect(screen.getByText('Bo')).toBeOnTheScreen();
    expect(screen.getAllByRole('button', { name: /^Claim seat/ })).toHaveLength(2);
    expect(await findLatestGame()).toBeNull();

    await userEvent.press(button('Claim seat 4'));
    expect(sync.claimSeat).toHaveBeenCalledWith('ABC234', 3, 'Cy');
    await waitFor(async () => expect(await findLatestGame()).toBe('ABC234'));

    const [anna, bo] = exampleGame.seats;
    await act(async () =>
      reportGame({ ...exampleGame, seats: [anna, bo, null, { id: 'cy', name: 'Cy' }] }),
    );
    expect(screen.getByLabelText('Cy has 40 life')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /^Claim seat/ })).toBeNull();
  });

  it('lets the player choose again when someone else was first', async () => {
    const { sync } = await openGame(exampleGame, 'cy');
    sync.claimSeat.mockRejectedValue(new GameSyncError('seatTaken'));
    await userEvent.press(button('Claim seat 3'));

    expect(await screen.findByText(/^Someone else took that seat/)).toBeOnTheScreen();
    expect(button('Claim seat 4')).toBeEnabled();
    expect(await findLatestGame()).toBeNull();
  });

  it('says when the last seat has been taken', async () => {
    await openGame({ ...exampleGame, seats: exampleGame.seats.slice(0, 2), life: [40, 33], commanderDamage: noCommanderDamage(2) }, 'cy');
    expect(screen.getByText('All seats are taken')).toBeOnTheScreen();
  });
});
