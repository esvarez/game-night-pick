import { drizzle } from 'drizzle-orm/expo-sqlite';
import { openDatabaseSync } from 'expo-sqlite';

import * as schema from './schema';

/** The SQLite file in the app's private storage. It stays until the app is uninstalled. */
export const DATABASE_NAME = 'game-night-pick.db';

const sqlite = openDatabaseSync(DATABASE_NAME);
// SQLite leaves foreign keys off by default; removing a game relies on them to delete its duels.
sqlite.execSync('PRAGMA foreign_keys = ON;');

export const db = drizzle(sqlite, { schema });
