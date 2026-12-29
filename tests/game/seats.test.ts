import { findSeat } from '@/game/seats';

const seats = [{ id: 'anna', name: 'Anna' }, null, { id: 'bo', name: 'Bo' }];

describe('findSeat', () => {
  it('finds the seat of a player, including the first one', () => {
    expect(findSeat({ seats }, 'anna')).toBe(0);
    expect(findSeat({ seats }, 'bo')).toBe(2);
  });

  it('returns null for a player without a seat', () => {
    expect(findSeat({ seats }, 'cy')).toBeNull();
  });
});
