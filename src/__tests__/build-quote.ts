import { type Quote } from 'src/lib/quiet-quotes';

const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;

export const NOW = new Date('2027-03-15T07:20:00.000Z');

export const daysBefore = (days: number, date = NOW) =>
  new Date(date.getTime() - days * DAY_IN_MILLISECONDS).toISOString();

// A quote that has just gone quiet, unless the test says otherwise.
export const buildQuote = (overrides: Partial<Quote> = {}): Quote => ({
  id: '00000000-0000-4000-8000-000000000001',
  name: 'New ovens for Harbour Bakery',
  stage: 'PROPOSAL',
  amount: { amountMicros: 4_200_000_000, currencyCode: 'USD' },
  ownerId: '00000000-0000-4000-8000-00000000000a',
  quoteSentAt: daysBefore(7),
  quoteFollowUps: 0,
  lastFollowUpAt: null,
  ...overrides,
});
