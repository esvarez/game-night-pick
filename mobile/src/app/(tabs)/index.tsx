import { Link } from 'expo-router';
import { Text } from 'react-native';

import { PagePlaceholder } from '@/components/PagePlaceholder';

export default function CollectionScreen() {
  return (
    <PagePlaceholder
      title="Collection"
      description="The games you own, with filters and sorting."
      issue="#19"
    >
      <Link href="/game/1" className="text-base text-blue-600 dark:text-blue-400">
        <Text>Open a sample game detail</Text>
      </Link>
    </PagePlaceholder>
  );
}
