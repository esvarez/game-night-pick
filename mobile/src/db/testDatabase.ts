import path from 'node:path';

import { drizzle } from 'drizzle-orm/sql-js';
import { migrate } from 'drizzle-orm/sql-js/migrator';
import initSqlJs from 'sql.js';

import type { AppDatabase } from './repository';
import * as schema from './schema';

const MIGRATIONS_FOLDER = path.join(__dirname, '../../drizzle');

/**
 * Opens an SQLite database in memory with sql.js and runs the app's migrations,
 * so repository tests run in Node against the same schema as the phone.
 * Pass the bytes of an earlier database to reopen it.
 */
export async function openTestDatabase(data?: Uint8Array) {
  const SQL = await initSqlJs();
  const sqlite = new SQL.Database(data);
  sqlite.run('PRAGMA foreign_keys = ON;');
  const db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
  return { db: db as AppDatabase, sqlite };
}
