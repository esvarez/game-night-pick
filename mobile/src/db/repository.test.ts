import { describe, expect, it } from '@jest/globals';
import type { CatalogGame } from '@game-night-pick/shared';
import { DEFAULT_ELO } from '@game-night-pick/shared';

import {
  addGame,
  getGame,
  getSetting,
  listGames,
  recordDuel,
  removeGame,
  setSetting,
  undoLastDuel,
  updateNotes,
} from './repository';
import { openTestDatabase } from './testDatabase';

const catan: CatalogGame = {
  bggId: 13,
  name: 'CATAN',
  image: 'https://cf.geekdo-images.com/catan.jpg',
  minPlayers: 3,
  maxPlayers: 4,
  minTime: 60,
  maxTime: 120,
  weight: 2.29,
  categories: ['Economic', 'Negotiation'],
  mechanics: ['Dice Rolling', 'Trading'],
  bggRank: 571,
  bggRating: 7.1,
  bggFetchedAt: '2026-12-01T10:00:00.000Z',
};

const azul: CatalogGame = {
  ...catan,
  bggId: 230802,
  name: 'Azul',
  image: null,
  minPlayers: 2,
  bggRank: null,
  bggRating: null,
  categories: ['Abstract Strategy'],
  mechanics: ['Pattern Building'],
};

const addedAt = new Date('2026-12-21T12:00:00.000Z');

describe('games', () => {
  it('adds a game at the default Elo with empty personal fields', async () => {
    const { db } = await openTestDatabase();

    const game = addGame(db, catan, { now: addedAt });

    expect(game).toEqual({
      ...catan,
      elo: DEFAULT_ELO,
      duelCount: 0,
      notes: '',
      addedAt: addedAt.toISOString(),
    });
    expect(getGame(db, 13)).toEqual(game);
  });

  it('keeps the stored game when the same game is added again', async () => {
    const { db } = await openTestDatabase();
    addGame(db, catan);
    updateNotes(db, 13, 'Great with 4');

    const again = addGame(db, { ...catan, name: 'Renamed' });

    expect(again.name).toBe('CATAN');
    expect(again.notes).toBe('Great with 4');
    expect(listGames(db)).toHaveLength(1);
  });

  it('keeps the star rating when one is given', async () => {
    const { db } = await openTestDatabase();

    expect(addGame(db, catan, { stars: 4 }).stars).toBe(4);
  });

  it('lists games by name', async () => {
    const { db } = await openTestDatabase();
    addGame(db, catan);
    addGame(db, azul);

    expect(listGames(db).map((game) => game.name)).toEqual(['Azul', 'CATAN']);
  });

  it('round-trips nulls and lists from BGG', async () => {
    const { db } = await openTestDatabase();
    addGame(db, azul);

    const stored = getGame(db, azul.bggId);

    expect(stored?.image).toBeNull();
    expect(stored?.bggRank).toBeNull();
    expect(stored?.mechanics).toEqual(['Pattern Building']);
  });

  it('returns undefined for a game that is not in the collection', async () => {
    const { db } = await openTestDatabase();

    expect(getGame(db, 999)).toBeUndefined();
  });

  it('removes a game and the duels it took part in', async () => {
    const { db } = await openTestDatabase();
    addGame(db, catan);
    addGame(db, azul);
    recordDuel(db, {
      winnerId: 13,
      loserId: azul.bggId,
      winnerEloAfter: 1516,
      loserEloAfter: 1484,
    });

    removeGame(db, 13);

    expect(getGame(db, 13)).toBeUndefined();
    expect(undoLastDuel(db)).toBeUndefined();
  });

  it('refuses to update notes for a game that is not in the collection', async () => {
    const { db } = await openTestDatabase();

    expect(() => updateNotes(db, 999, 'x')).toThrow('Game 999 is not in the collection');
  });
});

describe('duels', () => {
  it('records a duel and applies the new ratings to both games', async () => {
    const { db } = await openTestDatabase();
    addGame(db, catan);
    addGame(db, azul);
    const now = new Date('2026-12-21T13:00:00.000Z');

    const duel = recordDuel(
      db,
      { winnerId: 13, loserId: azul.bggId, winnerEloAfter: 1516, loserEloAfter: 1484 },
      now,
    );

    expect(duel).toMatchObject({
      winnerId: 13,
      loserId: azul.bggId,
      winnerEloBefore: DEFAULT_ELO,
      winnerEloAfter: 1516,
      loserEloBefore: DEFAULT_ELO,
      loserEloAfter: 1484,
      createdAt: now.toISOString(),
    });
    expect(duel.id).toHaveLength(26);
    expect(getGame(db, 13)).toMatchObject({ elo: 1516, duelCount: 1 });
    expect(getGame(db, azul.bggId)).toMatchObject({ elo: 1484, duelCount: 1 });
  });

  it('undoes only the most recent duel', async () => {
    const { db } = await openTestDatabase();
    addGame(db, catan);
    addGame(db, azul);
    recordDuel(
      db,
      { winnerId: 13, loserId: azul.bggId, winnerEloAfter: 1516, loserEloAfter: 1484 },
      new Date('2026-12-21T13:00:00.000Z'),
    );
    const second = recordDuel(
      db,
      { winnerId: azul.bggId, loserId: 13, winnerEloAfter: 1501, loserEloAfter: 1499 },
      new Date('2026-12-21T13:01:00.000Z'),
    );

    expect(undoLastDuel(db)).toEqual(second);
    expect(getGame(db, 13)).toMatchObject({ elo: 1516, duelCount: 1 });
    expect(getGame(db, azul.bggId)).toMatchObject({ elo: 1484, duelCount: 1 });
  });

  it('returns undefined when there is no duel to undo', async () => {
    const { db } = await openTestDatabase();

    expect(undoLastDuel(db)).toBeUndefined();
  });

  it('refuses a duel with a game that is not in the collection', async () => {
    const { db } = await openTestDatabase();
    addGame(db, catan);

    expect(() =>
      recordDuel(db, { winnerId: 13, loserId: 999, winnerEloAfter: 1516, loserEloAfter: 1484 }),
    ).toThrow('Game 999 is not in the collection');
    expect(getGame(db, 13)).toMatchObject({ elo: DEFAULT_ELO, duelCount: 0 });
  });

  it('refuses a duel of a game against itself', async () => {
    const { db } = await openTestDatabase();
    addGame(db, catan);

    expect(() =>
      recordDuel(db, { winnerId: 13, loserId: 13, winnerEloAfter: 1516, loserEloAfter: 1484 }),
    ).toThrow('A game cannot duel itself');
  });
});

describe('settings', () => {
  it('stores and replaces a value', async () => {
    const { db } = await openTestDatabase();

    expect(getSetting(db, 'bggUsername')).toBeUndefined();
    setSetting(db, 'bggUsername', 'erick');
    setSetting(db, 'bggUsername', 'erick2');

    expect(getSetting(db, 'bggUsername')).toBe('erick2');
  });
});

describe('persistence', () => {
  it('keeps the data when the database is closed and opened again', async () => {
    const first = await openTestDatabase();
    addGame(first.db, catan);
    addGame(first.db, azul);
    recordDuel(first.db, {
      winnerId: 13,
      loserId: azul.bggId,
      winnerEloAfter: 1516,
      loserEloAfter: 1484,
    });
    const bytes = first.sqlite.export();
    first.sqlite.close();

    // Opening again runs the migrations again, as the app does on every start.
    const second = await openTestDatabase(bytes);

    expect(listGames(second.db).map((game) => [game.name, game.elo])).toEqual([
      ['Azul', 1484],
      ['CATAN', 1516],
    ]);
  });
});
