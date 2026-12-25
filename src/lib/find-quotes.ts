import { type CoreApiClient } from 'twenty-client-sdk/core';

import {
  isQuietQuote,
  isUndecidedQuote,
  quietSince,
  type QuietQuotesSettings,
  type Quote,
} from 'src/lib/quiet-quotes';

// The most records Twenty reads or writes in one request.
export const RECORDS_PER_REQUEST = 200;

type QuoteFilter = {
  quoteSentAt: { lte: string };
  quoteFollowUps?: { lt: number };
};

// The filters only keep the pages few. The rules in quiet-quotes.ts have the
// last word, because stage names differ between workspaces and the API refuses
// a filter on a stage it does not know.
const readQuotes = async (
  client: CoreApiClient,
  filter: QuoteFilter,
): Promise<Quote[]> => {
  const quotes: Quote[] = [];
  let hasNextPage = true;
  let after: string | undefined;

  while (hasNextPage) {
    const { opportunities } = await client.query({
      opportunities: {
        __args: {
          filter,
          orderBy: [{ id: 'AscNullsLast' }],
          first: RECORDS_PER_REQUEST,
          after,
        },
        edges: {
          node: {
            id: true,
            name: true,
            stage: true,
            amount: { amountMicros: true, currencyCode: true },
            ownerId: true,
            quoteSentAt: true,
            quoteFollowUps: true,
            lastFollowUpAt: true,
          },
        },
        pageInfo: { hasNextPage: true, endCursor: true },
      },
    });

    if (!opportunities) {
      throw new Error('Could not read the deals');
    }

    quotes.push(
      ...opportunities.edges.map(({ node }: { node: Quote }) => node),
    );

    hasNextPage = opportunities.pageInfo.hasNextPage;
    after = opportunities.pageInfo.endCursor;
  }

  return quotes;
};

export const findQuietQuotes = async (
  client: CoreApiClient,
  settings: QuietQuotesSettings,
  now: Date,
) => {
  const quotes = await readQuotes(client, {
    quoteSentAt: { lte: quietSince(now, settings).toISOString() },
    quoteFollowUps: { lt: settings.maxFollowUps },
  });

  return quotes.filter((quote) => isQuietQuote(quote, settings, now));
};

export const findUndecidedQuotes = async (
  client: CoreApiClient,
  settings: QuietQuotesSettings,
  now: Date,
) => {
  const quotes = await readQuotes(client, {
    quoteSentAt: { lte: quietSince(now, settings).toISOString() },
  });

  return quotes.filter((quote) => isUndecidedQuote(quote, settings, now));
};
