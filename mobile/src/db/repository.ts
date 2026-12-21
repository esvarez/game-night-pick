import type { BggId, CatalogGame, Duel, Game, StarRating } from '@game-night-pick/shared';
import { DEFAULT_ELO } from '@game-night-pick/shared';
import { asc, desc, eq, sql } from 'drizzle-orm';
import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';

import * as schema from './schema';
import { ulid } from './ulid';

/**
 * The app's database. Typed by the schema and the sync API that both
 * expo-sqlite (on the phone) and sql.js (in tests) provide.
 */
export type AppDatabase = BaseSQLiteDatabase<'sync', unknown, typeof schema>;

/** Screens read and write the database only through these functions, never with raw SQL. */

export function listGames(db: AppDatabase): Game[] {
  return db.select().from(schema.games).orderBy(asc(schema.games.name)).all().map(toGame);
}

export function getGame(db: AppDatabase, bggId: BggId): Game | undefined {
  const row = db.select().from(schema.games).where(eq(schema.games.bggId, bggId)).get();
  return row ? toGame(row) : undefined;
}

export interface AddGameOptions {
  stars?: StarRating;
  now?: Date;
}

/**
 * Adds a game from BGG to the collection, starting at the default Elo. If the
 * game is already there, nothing changes and the stored game is returned.
 */
export function addGame(db: AppDatabase, game: CatalogGame, options: AddGameOptions = {}): Game {
  const { stars, now = new Date() } = options;
  db.insert(schema.games)
    .values({
      ...game,
      elo: DEFAULT_ELO,
      duelCount: 0,
      notes: '',
      stars: stars ?? null,
      addedAt: now.toISOString(),
    })
    .onConflictDoNothing()
    .run();
  return requireGame(db, game.bggId);
}

export function updateNotes(db: AppDatabase, bggId: BggId, notes: string): Game {
  db.update(schema.games).set({ notes }).where(eq(schema.games.bggId, bggId)).run();
  return requireGame(db, bggId);
}

/** Removes a game and every duel it took part in. */
export function removeGame(db: AppDatabase, bggId: BggId): void {
  db.delete(schema.games).where(eq(schema.games.bggId, bggId)).run();
}

export interface DuelResult {
  winnerId: BggId;
  loserId: BggId;
  /** New ratings, computed by the Elo logic in the shared package (#25). */
  winnerEloAfter: number;
  loserEloAfter: number;
}

/** Saves a duel and applies the new ratings to both games, all or nothing. */
export function recordDuel(db: AppDatabase, result: DuelResult, now: Date = new Date()): Duel {
  if (result.winnerId === result.loserId) {
    throw new Error('A game cannot duel itself');
  }

  return db.transaction((tx) => {
    const winner = requireGame(tx, result.winnerId);
    const loser = requireGame(tx, result.loserId);

    const duel: Duel = {
      id: ulid(now.getTime()),
      winnerId: winner.bggId,
      loserId: loser.bggId,
      winnerEloBefore: winner.elo,
      winnerEloAfter: result.winnerEloAfter,
      loserEloBefore: loser.elo,
      loserEloAfter: result.loserEloAfter,
      createdAt: now.toISOString(),
    };

    tx.insert(schema.duels).values(duel).run();
    setRating(tx, winner.bggId, duel.winnerEloAfter, 1);
    setRating(tx, loser.bggId, duel.loserEloAfter, 1);
    return duel;
  });
}

/** Undoes the most recent duel: restores both ratings and deletes it. Returns it, if any. */
export function undoLastDuel(db: AppDatabase): Duel | undefined {
  return db.transaction((tx) => {
    const last = tx.select().from(schema.duels).orderBy(desc(schema.duels.id)).limit(1).get();
    if (!last) return undefined;

    setRating(tx, last.winnerId, last.winnerEloBefore, -1);
    setRating(tx, last.loserId, last.loserEloBefore, -1);
    tx.delete(schema.duels).where(eq(schema.duels.id, last.id)).run();
    return last;
  });
}

export function getSetting(db: AppDatabase, key: string): string | undefined {
  return db.select().from(schema.settings).where(eq(schema.settings.key, key)).get()?.value;
}

export function setSetting(db: AppDatabase, key: string, value: string): void {
  db.insert(schema.settings)
    .values({ key, value })
    .onConflictDoUpdate({ target: schema.settings.key, set: { value } })
    .run();
}

function requireGame(db: AppDatabase, bggId: BggId): Game {
  const game = getGame(db, bggId);
  if (!game) throw new Error(`Game ${String(bggId)} is not in the collection`);
  return game;
}

function setRating(db: AppDatabase, bggId: BggId, elo: number, duelCountChange: 1 | -1): void {
  db.update(schema.games)
    .set({ elo, duelCount: sql`${schema.games.duelCount} + ${duelCountChange}` })
    .where(eq(schema.games.bggId, bggId))
    .run();
}

/** Maps a row to the shared `Game` type, which leaves `stars` out when it isn't set. */
function toGame({ stars, ...row }: schema.GameRow): Game {
  return stars === null ? row : { ...row, stars };
}
