import { describe, expect, it } from 'vitest';

import { describeUndecidedQuotes } from 'src/lib/describe-undecided-quotes';

const dollars = { currencyCode: 'USD', amountMicros: 38_200_000_000 };
const euros = { currencyCode: 'EUR', amountMicros: 4_000_000_000 };

describe('describeUndecidedQuotes', () => {
  it.each([
    [{ count: 14, totals: [dollars] }, '14 undecided quotes worth $38,200'],
    [{ count: 1, totals: [dollars] }, '1 undecided quote worth $38,200'],
    [
      { count: 5, totals: [euros, dollars] },
      '5 undecided quotes worth €4,000 + $38,200',
    ],
    [{ count: 2, totals: [] }, '2 undecided quotes'],
    [{ count: 0, totals: [] }, 'No undecided quotes'],
  ])('should turn %j into "%s"', (summary, sentence) => {
    expect(describeUndecidedQuotes(summary, 'en-US')).toBe(sentence);
  });
});
