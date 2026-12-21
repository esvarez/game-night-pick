import { DEFAULT_ELO } from '@game-night-pick/shared';
import { Text } from 'react-native';

import { PagePlaceholder } from '@/components/PagePlaceholder';

export default function RankingScreen() {
  return (
    <PagePlaceholder title="Ranking" description="Your games from best to worst." issue="#30">
      <Text className="text-base text-slate-600 dark:text-slate-300">
        Every game starts at {DEFAULT_ELO} Elo.
      </Text>
    </PagePlaceholder>
  );
}
