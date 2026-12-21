import type { BggId, IsoDateString, StarRating } from '@game-night-pick/shared';
import { index, integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

/**
 * A game in the collection: the data pulled from BGG (`CatalogGame`) and the
 * personal fields (`UserGame`) in one row, since the phone has one user.
 */
export const games = sqliteTable('games', {
  bggId: integer('bgg_id').$type<BggId>().primaryKey(),
  name: text('name').notNull(),
  image: text('image'),
  minPlayers: integer('min_players').notNull(),
  maxPlayers: integer('max_players').notNull(),
  minTime: integer('min_time').notNull(),
  maxTime: integer('max_time').notNull(),
  weight: real('weight').notNull(),
  categories: text('categories', { mode: 'json' }).$type<string[]>().notNull(),
  mechanics: text('mechanics', { mode: 'json' }).$type<string[]>().notNull(),
  bggRank: integer('bgg_rank'),
  bggRating: real('bgg_rating'),
  bggFetchedAt: text('bgg_fetched_at').$type<IsoDateString>().notNull(),
  elo: real('elo').notNull(),
  duelCount: integer('duel_count').notNull().default(0),
  notes: text('notes').notNull().default(''),
  stars: integer('stars').$type<StarRating>(),
  addedAt: text('added_at').$type<IsoDateString>().notNull(),
});

/** Every 1v1 result, with the ratings before and after so the last one can be undone. */
export const duels = sqliteTable(
  'duels',
  {
    /** ULID, so ids sort by creation time. */
    id: text('id').primaryKey(),
    winnerId: integer('winner_id')
      .$type<BggId>()
      .notNull()
      .references(() => games.bggId, { onDelete: 'cascade' }),
    loserId: integer('loser_id')
      .$type<BggId>()
      .notNull()
      .references(() => games.bggId, { onDelete: 'cascade' }),
    winnerEloBefore: real('winner_elo_before').notNull(),
    winnerEloAfter: real('winner_elo_after').notNull(),
    loserEloBefore: real('loser_elo_before').notNull(),
    loserEloAfter: real('loser_elo_after').notNull(),
    createdAt: text('created_at').$type<IsoDateString>().notNull(),
  },
  (table) => [
    index('duels_winner_id_idx').on(table.winnerId),
    index('duels_loser_id_idx').on(table.loserId),
  ],
);

/** App settings as key/value pairs, e.g. `bggUsername`. */
export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
});

export type GameRow = typeof games.$inferSelect;
export type DuelRow = typeof duels.$inferSelect;
