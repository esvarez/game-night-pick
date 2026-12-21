import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import type { ReactNode } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import migrations from '../../drizzle/migrations';
import { db } from './client';

/** Runs any pending migrations when the app starts and renders the app once the database is ready. */
export function DatabaseGate({ children }: { children: ReactNode }) {
  const { success, error } = useMigrations(db, migrations);

  if (error) {
    return (
      <View className="flex-1 items-center justify-center gap-2 bg-slate-50 p-6 dark:bg-slate-950">
        <Text className="text-lg font-semibold text-slate-900 dark:text-slate-50">
          Your game database couldn't be opened
        </Text>
        <Text className="text-center text-slate-600 dark:text-slate-300">{error.message}</Text>
      </View>
    );
  }

  if (!success) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-50 dark:bg-slate-950">
        <ActivityIndicator />
      </View>
    );
  }

  return children;
}
