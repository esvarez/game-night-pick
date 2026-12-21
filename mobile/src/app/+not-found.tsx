import { Link, Stack } from 'expo-router';
import { Text } from 'react-native';

import { PagePlaceholder } from '@/components/PagePlaceholder';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Not found' }} />
      <PagePlaceholder
        title="Screen not found"
        description="There is nothing at this address."
        issue="n/a"
      >
        <Link href="/" className="text-base text-blue-600 dark:text-blue-400">
          <Text>Go to your collection</Text>
        </Link>
      </PagePlaceholder>
    </>
  );
}
