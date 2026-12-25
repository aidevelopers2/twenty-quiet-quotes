import { type CoreApiClient } from 'twenty-client-sdk/core';
import { v5 as uuidv5 } from 'uuid';

import { APPLICATION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { findQuietQuotes, RECORDS_PER_REQUEST } from 'src/lib/find-quotes';
import {
  lastContactAt,
  type QuietQuotesSettings,
  type Quote,
} from 'src/lib/quiet-quotes';

// When this many deals fail in a row, the server is the problem and not the
// deals.
const MOST_FAILURES_IN_A_ROW = 5;

export type FollowUpResult = {
  quietQuotes: number;
  followedUp: number;
  failedDealIds: string[];
};

// Noon UTC is the same date almost everywhere, so the task is due today for
// the whole team.
const dueToday = (now: Date) =>
  `${now.toISOString().slice(0, 'YYYY-MM-DD'.length)}T12:00:00.000Z`;

// Runs never start at the same second of the day. With the time rounded down to
// the hour, the run a week later does not miss the quote by a few seconds.
const startOfHour = (now: Date) =>
  `${now.toISOString().slice(0, 'YYYY-MM-DDTHH'.length)}:00:00.000Z`;

// The same quote with the same last contact always gets the same ids.
const followUpId = (record: 'task' | 'taskTarget', quote: Quote) =>
  uuidv5(
    `${record}:${quote.id}:${lastContactAt(quote)?.toISOString()}`,
    APPLICATION_UNIVERSAL_IDENTIFIER,
  );

// A run can stop between any two of these writes. The deals are updated last,
// so the next run finds them again and repeats the writes. With the same ids
// that changes the existing tasks instead of adding more.
const writeFollowUps = async (
  client: CoreApiClient,
  quotes: Quote[],
  now: Date,
) => {
  await client.mutation({
    createTasks: {
      __args: {
        data: quotes.map((quote) => ({
          id: followUpId('task', quote),
          title: `Follow up on the quote: ${quote.name || 'Untitled'}`,
          dueAt: dueToday(now),
          assigneeId: quote.ownerId,
        })),
        upsert: true,
      },
      id: true,
    },
  });

  await client.mutation({
    createTaskTargets: {
      __args: {
        data: quotes.map((quote) => ({
          id: followUpId('taskTarget', quote),
          taskId: followUpId('task', quote),
          targetOpportunityId: quote.id,
        })),
        upsert: true,
      },
      id: true,
    },
  });

  // One update writes the same values to all its deals, so there is one update
  // for each count.
  for (const quoteFollowUps of new Set(
    quotes.map((quote) => quote.quoteFollowUps),
  )) {
    const dealIds = quotes
      .filter((quote) => quote.quoteFollowUps === quoteFollowUps)
      .map((quote) => quote.id);

    await client.mutation({
      updateOpportunities: {
        __args: {
          filter: { id: { in: dealIds } },
          data: {
            quoteFollowUps: quoteFollowUps + 1,
            lastFollowUpAt: startOfHour(now),
          },
        },
        id: true,
      },
    });
  }
};

export const followUpQuietQuotes = async (
  client: CoreApiClient,
  settings: QuietQuotesSettings,
  now: Date,
): Promise<FollowUpResult> => {
  const quotes = await findQuietQuotes(client, settings, now);
  const failedDealIds: string[] = [];
  let failuresInARow = 0;

  const followUp = async (batch: Quote[]): Promise<void> => {
    try {
      await writeFollowUps(client, batch, now);
      failuresInARow = 0;
    } catch (error) {
      // One bad deal fails the whole request, so halve the batch until that
      // deal stands alone.
      if (batch.length > 1) {
        const middle = Math.ceil(batch.length / 2);

        await followUp(batch.slice(0, middle));
        await followUp(batch.slice(middle));

        return;
      }

      const [{ id }] = batch;

      console.error(`No follow-up for deal ${id}:`, error);
      failedDealIds.push(id);
      failuresInARow += 1;

      if (failuresInARow === MOST_FAILURES_IN_A_ROW) {
        throw error;
      }
    }
  };

  for (let start = 0; start < quotes.length; start += RECORDS_PER_REQUEST) {
    await followUp(quotes.slice(start, start + RECORDS_PER_REQUEST));
  }

  return {
    quietQuotes: quotes.length,
    followedUp: quotes.length - failedDealIds.length,
    failedDealIds,
  };
};
