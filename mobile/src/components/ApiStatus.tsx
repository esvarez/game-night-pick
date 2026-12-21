import type { ApiClient } from '@game-night-pick/shared';
import { useQuery } from '@tanstack/react-query';
import { Text } from 'react-native';

import { api } from '@/lib/api';

interface ApiStatusProps {
  /** The client to check; defaults to the app's. `null` means no server is set up. */
  client?: ApiClient | null;
}

/** Shows whether the BGG lookup server answers `GET /health`. */
export function ApiStatus({ client = api }: ApiStatusProps) {
  const health = useQuery({
    queryKey: ['health'],
    queryFn: () => {
      if (!client) throw new Error('No server set up');
      return client.health();
    },
    enabled: client !== null,
  });

  let label: string;
  if (!client) label = 'not set up (EXPO_PUBLIC_API_URL)';
  else if (health.isPending) label = 'checking…';
  else if (health.isError) label = `unreachable (${health.error.message})`;
  else label = 'online';

  return (
    <Text className="text-base text-slate-600 dark:text-slate-300">BGG lookup server: {label}</Text>
  );
}
