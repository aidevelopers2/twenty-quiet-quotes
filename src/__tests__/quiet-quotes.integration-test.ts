import { randomUUID } from 'node:crypto';

import { CoreApiClient } from 'twenty-client-sdk/core';
import { MetadataApiClient } from 'twenty-client-sdk/metadata';
import { RestApiClient } from 'twenty-client-sdk/rest';
import { beforeAll, describe, expect, it } from 'vitest';

import { UNDECIDED_QUOTES_PATH } from 'src/constants/undecided-quotes-path';
import { FOLLOW_UP_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

import { daysBefore } from './build-quote';

const NOW = new Date();
const TODAY = NOW.toISOString().slice(0, 10);

const QUIET_DEAL = {
  id: randomUUID(),
  name: 'New ovens for Harbour Bakery',
  stage: 'PROPOSAL',
  amount: { amountMicros: 4_200_000_000, currencyCode: 'USD' },
  quoteSentAt: daysBefore(10, NOW),
} as const;

const CHASED_ONCE_DEAL = {
  id: randomUUID(),
  name: 'Office move for Linden Studio',
  stage: 'PROPOSAL',
  amount: { amountMicros: 1_800_000_000, currencyCode: 'EUR' },
  quoteSentAt: daysBefore(40, NOW),
  quoteFollowUps: 1,
  lastFollowUpAt: daysBefore(9, NOW),
} as const;

const FRESH_DEAL = {
  id: randomUUID(),
  name: 'Garden lighting for Mill House',
  stage: 'PROPOSAL',
  amount: { amountMicros: 950_000_000, currencyCode: 'USD' },
  quoteSentAt: daysBefore(2, NOW),
} as const;

const WON_DEAL = {
  id: randomUUID(),
  name: 'Shop fitting for Blue Door Books',
  stage: 'CUSTOMER',
  amount: { amountMicros: 12_500_000_000, currencyCode: 'USD' },
  quoteSentAt: daysBefore(30, NOW),
} as const;

const CHASED_ENOUGH_DEAL = {
  id: randomUUID(),
  name: 'Roof repair for Station Cafe',
  stage: 'PROPOSAL',
  amount: { amountMicros: 7_300_000_000, currencyCode: 'USD' },
  quoteSentAt: daysBefore(60, NOW),
  quoteFollowUps: 3,
  lastFollowUpAt: daysBefore(30, NOW),
} as const;

const DEALS = [
  QUIET_DEAL,
  CHASED_ONCE_DEAL,
  FRESH_DEAL,
  WON_DEAL,
  CHASED_ENOUGH_DEAL,
];

// The quiet deal, the one chased once and the one chased enough.
const UNDECIDED_QUOTES = {
  count: 3,
  totals: [
    { currencyCode: 'EUR', amountMicros: 1_800_000_000 },
    { currencyCode: 'USD', amountMicros: 11_500_000_000 },
  ],
};

const readUndecidedQuotes = () =>
  new RestApiClient().get(`/s${UNDECIDED_QUOTES_PATH}`);

const runDailyJob = async () => {
  const client = new MetadataApiClient();

  const { findManyLogicFunctions } = await client.query({
    findManyLogicFunctions: { id: true, universalIdentifier: true },
  });
  const job = findManyLogicFunctions.find(
    ({ universalIdentifier }) =>
      universalIdentifier === FOLLOW_UP_FUNCTION_UNIVERSAL_IDENTIFIER,
  );

  if (!job) {
    throw new Error('The daily job is not installed');
  }

  const { executeOneLogicFunction } = await client.mutation({
    executeOneLogicFunction: {
      __args: { input: { id: job.id, payload: {} } },
      status: true,
      data: true,
      error: true,
    },
  });

  return executeOneLogicFunction;
};

describe('Quiet Quotes on a live server', () => {
  const client = new CoreApiClient();
  let ownerId: string | undefined;

  const readTasks = async () => {
    const { taskTargets } = await client.query({
      taskTargets: {
        __args: {
          filter: { targetOpportunityId: { in: DEALS.map(({ id }) => id) } },
        },
        edges: {
          node: {
            targetOpportunityId: true,
            task: { title: true, dueAt: true, assigneeId: true },
          },
        },
      },
    });

    return taskTargets?.edges.map(({ node }: { node: any }) => ({
      dealId: node.targetOpportunityId,
      title: node.task.title,
      dueOn: node.task.dueAt.slice(0, 10),
      assigneeId: node.task.assigneeId,
    }));
  };

  beforeAll(async () => {
    const { workspaceMembers } = await client.query({
      workspaceMembers: {
        __args: { first: 1 },
        edges: { node: { id: true } },
      },
    });

    ownerId = workspaceMembers?.edges[0]?.node.id;

    await client.mutation({
      createOpportunities: {
        __args: { data: [{ ...QUIET_DEAL, ownerId }, ...DEALS.slice(1)] },
        id: true,
      },
    });
  });

  it('should turn away a caller who is not logged in', async () => {
    const response = await fetch(
      `${process.env.TWENTY_API_URL}/s${UNDECIDED_QUOTES_PATH}`,
    );

    expect([401, 403]).toContain(response.status);
  });

  it('should count the undecided quotes, with one total for each currency', async () => {
    expect(await readUndecidedQuotes()).toEqual(UNDECIDED_QUOTES);
  });

  it('should add one task for each quiet quote and none on a second run', async () => {
    const expectedTasks = [
      {
        dealId: QUIET_DEAL.id,
        title: 'Follow up on the quote: New ovens for Harbour Bakery',
        dueOn: TODAY,
        assigneeId: ownerId,
      },
      {
        dealId: CHASED_ONCE_DEAL.id,
        title: 'Follow up on the quote: Office move for Linden Studio',
        dueOn: TODAY,
        assigneeId: null,
      },
    ];

    expect(await runDailyJob()).toMatchObject({
      status: 'SUCCESS',
      data: { quietQuotes: 2, followedUp: 2, failedDealIds: [] },
    });

    const tasks = await readTasks();

    expect(tasks).toHaveLength(2);
    expect(tasks).toEqual(expect.arrayContaining(expectedTasks));

    expect(await runDailyJob()).toMatchObject({
      status: 'SUCCESS',
      data: { quietQuotes: 0, followedUp: 0, failedDealIds: [] },
    });
    expect(await readTasks()).toHaveLength(2);

    // Chasing a quote does not decide it.
    expect(await readUndecidedQuotes()).toEqual(UNDECIDED_QUOTES);
  });
});
