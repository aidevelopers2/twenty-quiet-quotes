import { afterEach, describe, expect, it, vi } from 'vitest';

import { followUpQuietQuotes } from 'src/lib/follow-up-quiet-quotes';
import { DEFAULT_SETTINGS } from 'src/lib/settings';

import { buildQuote, daysBefore, NOW } from './build-quote';
import { createFakeCrm } from './fake-crm';

type FakeCrm = ReturnType<typeof createFakeCrm>;

const run = (crm: FakeCrm, now = NOW) =>
  followUpQuietQuotes(crm.client, DEFAULT_SETTINGS, now);

const dealId = (number: number) =>
  `00000000-0000-4000-8000-${String(number).padStart(12, '0')}`;

const buildDeals = (count: number) =>
  Array.from({ length: count }, (_, index) =>
    buildQuote({ id: dealId(index + 1), name: `Deal ${index + 1}` }),
  );

const daysLater = (days: number) => new Date(daysBefore(-days));

// A task holds the name of its deal, every other request holds the id.
const isAbout = (args: object, number: number) =>
  new RegExp(`Deal ${number}"|${dealId(number)}"`).test(JSON.stringify(args));

describe('followUpQuietQuotes', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should put a task that is due today on the list of the owner', async () => {
    const quote = buildQuote();
    const crm = createFakeCrm([quote]);

    expect(await run(crm)).toEqual({
      quietQuotes: 1,
      followedUp: 1,
      failedDealIds: [],
    });
    expect(crm.tasksFor(quote.id)).toEqual([
      expect.objectContaining({
        title: 'Follow up on the quote: New ovens for Harbour Bakery',
        dueAt: '2027-03-15T12:00:00.000Z',
        assigneeId: quote.ownerId,
      }),
    ]);
    expect(crm.deal(quote.id)).toMatchObject({
      quoteFollowUps: 1,
      lastFollowUpAt: '2027-03-15T07:00:00.000Z',
    });
  });

  it('should leave the task unassigned when the deal has no owner', async () => {
    const quote = buildQuote({ ownerId: null });
    const crm = createFakeCrm([quote]);

    await run(crm);

    expect(crm.tasksFor(quote.id)).toEqual([
      expect.objectContaining({ assigneeId: null }),
    ]);
  });

  it('should only touch quiet quotes', async () => {
    const crm = createFakeCrm([
      buildQuote({ id: dealId(1), quoteSentAt: daysBefore(2) }),
      buildQuote({ id: dealId(2), stage: 'CUSTOMER' }),
      buildQuote({ id: dealId(3), stage: 'LOST' }),
      buildQuote({ id: dealId(4), quoteFollowUps: 3 }),
      buildQuote({ id: dealId(5), quoteSentAt: null }),
      buildQuote({ id: dealId(6) }),
    ]);

    expect(await run(crm)).toMatchObject({ quietQuotes: 1, followedUp: 1 });
    expect(crm.taskCount).toBe(1);
    expect(crm.tasksFor(dealId(6))).toHaveLength(1);
  });

  it('should read every page and write in batches', async () => {
    const crm = createFakeCrm(buildDeals(450));

    expect(await run(crm)).toMatchObject({ followedUp: 450 });
    expect(crm.taskCount).toBe(450);

    // Three pages, then three writes for each of the three batches.
    expect(crm.requests).toHaveLength(3 + 3 * 3);
  });

  it('should add nothing when it runs again on the same day', async () => {
    const crm = createFakeCrm(buildDeals(3));

    await run(crm);

    const laterThatDay = new Date('2027-03-15T21:00:00.000Z');

    expect(await run(crm, laterThatDay)).toMatchObject({ quietQuotes: 0 });
    expect(crm.taskCount).toBe(3);
  });

  it('should follow up three times, a week apart, and then stop', async () => {
    const quote = buildQuote();
    const crm = createFakeCrm([quote]);
    const daysWithNewTask: number[] = [];

    for (let day = 0; day < 60; day += 1) {
      // No two runs start at the same moment of the day.
      const secondsEarly = (day * 37) % 60;
      const { followedUp } = await run(
        crm,
        new Date(daysLater(day).getTime() - secondsEarly * 1000),
      );

      if (followedUp > 0) {
        daysWithNewTask.push(day);
      }
    }

    expect(daysWithNewTask).toEqual([0, 7, 14]);
    expect(crm.tasksFor(quote.id)).toHaveLength(3);
  });

  it('should start again when the count is set back to 0', async () => {
    const quote = buildQuote({
      quoteFollowUps: 3,
      lastFollowUpAt: daysBefore(20),
    });
    const crm = createFakeCrm([quote]);

    expect(await run(crm)).toMatchObject({ followedUp: 0 });

    crm.deal(quote.id).quoteFollowUps = 0;

    expect(await run(crm)).toMatchObject({ followedUp: 1 });
  });

  it.each(['createTasks', 'createTaskTargets', 'updateOpportunities'])(
    'should carry on with the other deals when %s fails for one of them',
    async (failingOperation) => {
      const logError = vi.spyOn(console, 'error').mockReturnValue();
      const crm = createFakeCrm(buildDeals(5));

      crm.refuses = (operation, args) =>
        operation === failingOperation && isAbout(args, 3);

      expect(await run(crm)).toEqual({
        quietQuotes: 5,
        followedUp: 4,
        failedDealIds: [dealId(3)],
      });
      expect(logError).toHaveBeenCalledOnce();

      for (const number of [1, 2, 4, 5]) {
        expect(crm.tasksFor(dealId(number))).toHaveLength(1);
        expect(crm.deal(dealId(number)).quoteFollowUps).toBe(1);
      }

      expect(crm.deal(dealId(3)).quoteFollowUps).toBe(0);
    },
  );

  it('should need few requests to single out one bad deal among many', async () => {
    vi.spyOn(console, 'error').mockReturnValue();

    const crm = createFakeCrm(buildDeals(200));

    crm.refuses = (operation, args) =>
      operation === 'createTasks' && isAbout(args, 3);

    expect(await run(crm)).toMatchObject({
      followedUp: 199,
      failedDealIds: [dealId(3)],
    });
    expect(crm.requests.length).toBeLessThan(50);
  });

  it('should not give up over bad deals that are spread out', async () => {
    vi.spyOn(console, 'error').mockReturnValue();

    const crm = createFakeCrm(buildDeals(100));
    const badDeals = [10, 25, 40, 55, 70, 85];

    crm.refuses = (_operation, args) =>
      badDeals.some((number) => isAbout(args, number));

    expect(await run(crm)).toEqual({
      quietQuotes: 100,
      followedUp: 94,
      failedDealIds: badDeals.map(dealId),
    });
  });

  it('should give up early when every write is refused, and catch up later', async () => {
    vi.spyOn(console, 'error').mockReturnValue();

    const crm = createFakeCrm(buildDeals(200));

    crm.refuses = (operation) => operation !== 'opportunities';

    await expect(run(crm)).rejects.toThrow('Refused createTasks');
    expect(crm.requests.length).toBeLessThan(25);

    crm.refuses = () => false;

    expect(await run(crm)).toMatchObject({ followedUp: 200 });
    expect(crm.taskCount).toBe(200);
  });

  it.each(['createTaskTargets', 'updateOpportunities'])(
    'should finish the next day, without a second task, when a run dies at %s',
    async (lastOperation) => {
      vi.spyOn(console, 'error').mockReturnValue();

      const crm = createFakeCrm(buildDeals(3));
      let isDown = false;

      crm.refuses = (operation) => {
        isDown ||= operation === lastOperation;

        return isDown;
      };
      expect(await run(crm)).toMatchObject({ followedUp: 0 });

      crm.refuses = () => false;
      expect(await run(crm, daysLater(1))).toMatchObject({ followedUp: 3 });

      expect(crm.taskCount).toBe(3);
      expect(crm.tasksFor(dealId(1))).toEqual([
        expect.objectContaining({ dueAt: '2027-03-16T12:00:00.000Z' }),
      ]);
      expect(crm.deal(dealId(1)).quoteFollowUps).toBe(1);
    },
  );
});
