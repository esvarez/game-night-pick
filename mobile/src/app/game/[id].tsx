import { useLocalSearchParams } from 'expo-router';

import { PagePlaceholder } from '@/components/PagePlaceholder';

export default function GameDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <PagePlaceholder
      title="Game detail"
      description={`BGG data, your notes, refresh and remove for game ${id}.`}
      issue="#32"
    />
  );
}
