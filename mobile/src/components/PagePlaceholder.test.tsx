import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { PagePlaceholder } from './PagePlaceholder';

describe('PagePlaceholder', () => {
  it('shows the title, the description and the issue that builds the screen', async () => {
    await render(<PagePlaceholder title="Duel" description="Pick the better game." issue="#29" />);

    expect(screen.getByText('Duel')).toBeTruthy();
    expect(screen.getByText('Pick the better game.')).toBeTruthy();
    expect(screen.getByText('Coming soon (#29).')).toBeTruthy();
  });

  it('renders extra content between the description and the issue', async () => {
    await render(
      <PagePlaceholder title="Ranking" description="Best to worst." issue="#30">
        <Text>Extra</Text>
      </PagePlaceholder>,
    );

    expect(screen.getByText('Extra')).toBeTruthy();
  });
});
