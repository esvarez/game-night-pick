import { ApiStatus } from '@/components/ApiStatus';
import { PagePlaceholder } from '@/components/PagePlaceholder';

export default function StatsScreen() {
  return (
    <PagePlaceholder
      title="Stats"
      description="Numbers about your collection and duels."
      issue="#35"
    >
      <ApiStatus />
    </PagePlaceholder>
  );
}
