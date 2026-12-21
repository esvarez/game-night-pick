# Data model

The app stores everything on the phone in one **SQLite** database, `game-night-pick.db`, through [Drizzle ORM](https://orm.drizzle.team) on `expo-sqlite`. There are no accounts and no cloud database: the phone has one user, and the server only looks games up on BoardGameGeek (#61).

The schema lives in [`mobile/src/db/schema.ts`](../mobile/src/db/schema.ts). Its rows match the types in `@game-night-pick/shared`.

## Tables

### `games`

One row per game in the collection: the data pulled from BGG (`CatalogGame`) and the personal fields (`UserGame`) together.

| Column                       | Type              | Notes                                                         |
| ---------------------------- | ----------------- | ------------------------------------------------------------- |
| `bgg_id`                     | integer, PK       | BGG "thing" id                                                |
| `name`                       | text              |                                                               |
| `image`                      | text, nullable    | Image URL; `null` when BGG has none                           |
| `min_players`, `max_players` | integer           |                                                               |
| `min_time`, `max_time`       | integer           | Minutes                                                       |
| `weight`                     | real              | 1 to 5; `0` when nobody has voted                             |
| `categories`, `mechanics`    | text (JSON)       | Arrays of names                                               |
| `bgg_rank`                   | integer, nullable | `null` when BGG lists the game as "Not Ranked"                |
| `bgg_rating`                 | real, nullable    | 1 to 10; `null` without ratings                               |
| `bgg_fetched_at`             | text              | ISO 8601; when the BGG data was last fetched                  |
| `elo`                        | real              | Starts at `DEFAULT_ELO` (1500)                                |
| `duel_count`                 | integer           | Duels the game took part in, so the app can show unsure ranks |
| `notes`                      | text              | Empty string by default                                       |
| `stars`                      | integer, nullable | Optional 1 to 5 seed for the starting Elo (#31)               |
| `added_at`                   | text              | ISO 8601                                                      |

### `duels`

Every 1v1 result, kept so the last one can be undone and for stats.

| Column                                  | Type     | Notes                                                              |
| --------------------------------------- | -------- | ------------------------------------------------------------------ |
| `id`                                    | text, PK | [ULID](https://github.com/ulid/spec), so ids sort by creation time |
| `winner_id`, `loser_id`                 | integer  | Foreign keys to `games.bgg_id`, `ON DELETE CASCADE`, each indexed  |
| `winner_elo_before`, `winner_elo_after` | real     |                                                                    |
| `loser_elo_before`, `loser_elo_after`   | real     |                                                                    |
| `created_at`                            | text     | ISO 8601                                                           |

### `settings`

Key/value pairs for app settings, such as `bggUsername` for the collection import (#39).

## Access

Screens never write SQL. They call the repository in [`mobile/src/db/repository.ts`](../mobile/src/db/repository.ts):

| Function                   | What it does                                                                                                                                                                      |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `listGames`                | Every game, sorted by name. Filters and sorting (#20 to #24) run on this list.                                                                                                    |
| `getGame`                  | One game, or `undefined`                                                                                                                                                          |
| `addGame`                  | Adds a game from BGG at the default Elo. Adding a game that's already there changes nothing.                                                                                      |
| `updateNotes`              | Saves the notes for a game                                                                                                                                                        |
| `removeGame`               | Deletes a game and its duels                                                                                                                                                      |
| `recordDuel`               | In one transaction: saves the duel with the ratings before and after, and updates both games' `elo` and `duel_count`. The new ratings come from the Elo logic in `shared/` (#25). |
| `undoLastDuel`             | In one transaction: restores both games' ratings from the newest duel and deletes it                                                                                              |
| `getSetting`, `setSetting` | Reads and writes a setting                                                                                                                                                        |

## Migrations

Drizzle Kit writes SQL migrations to `mobile/drizzle/` from the schema. The app runs any pending ones on every start, before the first screen shows (`mobile/src/db/DatabaseGate.tsx`).

After changing `schema.ts`:

```sh
npm run db:generate -w @game-night-pick/mobile
```

Commit the new files in `mobile/drizzle/` with the schema change. Never edit a migration that has shipped in a build; add a new one.

## Tests

The repository tests run in Node with [sql.js](https://sql.js.org), SQLite compiled to WebAssembly, and the same migrations as the phone (`mobile/src/db/testDatabase.ts`). Each test opens a fresh database in memory.

## Decisions

### SQLite with Drizzle instead of key-value storage

Filters, sorting and the ranking are queries over the whole collection, which SQL handles directly. Drizzle gives a typed schema in TypeScript and generated migrations for when the schema grows.

### One `games` table instead of separate catalog and personal tables

On the server, BGG data was shared between users. On the phone there is one user, so both halves of a game live in one row and listing the collection is one query.

### Removing a game removes its duels

`ON DELETE CASCADE` keeps undo simple: the newest duel always points to games that still exist. Stats count only games still in the collection. SQLite leaves foreign keys off by default, so the app turns them on when it opens the database.

### Elo is stored as a real number

Elo changes are fractional, so screens should round the rating when they show it.

### The phone holds the only copy

A lost phone without a device backup loses the ranking. The backup export and import (#36) covers this.
