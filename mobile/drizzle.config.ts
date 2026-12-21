import { defineConfig } from 'drizzle-kit';

// `npm run db:generate -w @game-night-pick/mobile` writes a migration to drizzle/ after a schema change.
export default defineConfig({
  dialect: 'sqlite',
  driver: 'expo',
  schema: './src/db/schema.ts',
  out: './drizzle',
});
