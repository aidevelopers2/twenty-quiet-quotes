import { describe, expect, it } from 'vitest';

import { findQuietQuotes, findUndecidedQuotes } from 'src/lib/find-quotes';
import { followUpQuietQuotes } from 'src/lib/follow-up-quiet-quotes';
import { DEFAULT_SETTINGS } from 'src/lib/settings';

import { buildQuote, NOW } from './build-quote';
import { createFakeCrm } from './fake-crm';

const buildDeals = (count: number) =>
  Array.from({ length: count }, (_, index) =>
    buildQuote({
      id: `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
    }),
  );

describe('findUndecidedQuotes', () => {
  it('should give the same number before and after the daily job', async () => {
    const { client } = createFakeCrm(buildDeals(450));

    expect(
      await findUndecidedQuotes(client, DEFAULT_SETTINGS, NOW),
    ).toHaveLength(450);

    await followUpQuietQuotes(client, DEFAULT_SETTINGS, NOW);

    expect(await findQuietQuotes(client, DEFAULT_SETTINGS, NOW)).toHaveLength(
      0,
    );
    expect(
      await findUndecidedQuotes(client, DEFAULT_SETTINGS, NOW),
    ).toHaveLength(450);
  });
});
