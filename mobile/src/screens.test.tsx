import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';

import RankingScreen from '@/app/(tabs)/ranking';

describe('RankingScreen', () => {
  it('shows the starting Elo from the shared package', async () => {
    await render(<RankingScreen />);

    expect(screen.getByText('Every game starts at 1500 Elo.')).toBeTruthy();
  });
});
