import { describe, expect, it } from 'vitest';

import {
  isQuietQuote,
  isUndecidedQuote,
  type Quote,
  summarizeQuotes,
} from 'src/lib/quiet-quotes';
import { DEFAULT_SETTINGS } from 'src/lib/settings';

import { buildQuote, daysBefore, NOW } from './build-quote';

const ONE_SECOND_IN_DAYS = 1 / (24 * 60 * 60);

const isQuiet = (overrides: Partial<Quote>) =>
  isQuietQuote(buildQuote(overrides), DEFAULT_SETTINGS, NOW);

describe('isQuietQuote', () => {
  it('should be quiet exactly 7 days after the quote was sent', () => {
    expect(isQuiet({ quoteSentAt: daysBefore(7) })).toBe(true);
  });

  it('should not be quiet one second before that', () => {
    expect(isQuiet({ quoteSentAt: daysBefore(7 - ONE_SECOND_IN_DAYS) })).toBe(
      false,
    );
  });

  it('should count from the last follow-up when that came later', () => {
    const quoteSentAt = daysBefore(30);

    expect(isQuiet({ quoteSentAt, lastFollowUpAt: daysBefore(6) })).toBe(false);
    expect(isQuiet({ quoteSentAt, lastFollowUpAt: daysBefore(7) })).toBe(true);
  });

  it('should count from the sent date when a new quote went out after the last follow-up', () => {
    expect(
      isQuiet({ quoteSentAt: daysBefore(2), lastFollowUpAt: daysBefore(20) }),
    ).toBe(false);
  });

  it('should not be quiet when a date lies in the future', () => {
    expect(isQuiet({ quoteSentAt: daysBefore(-3) })).toBe(false);
    expect(
      isQuiet({ quoteSentAt: daysBefore(30), lastFollowUpAt: daysBefore(-3) }),
    ).toBe(false);
  });

  it('should not be quiet when no quote was sent', () => {
    expect(isQuiet({ quoteSentAt: null })).toBe(false);
    expect(isQuiet({ quoteSentAt: null, lastFollowUpAt: daysBefore(30) })).toBe(
      false,
    );
  });

  it('should stop after the third follow-up', () => {
    expect(isQuiet({ quoteFollowUps: 2 })).toBe(true);
    expect(isQuiet({ quoteFollowUps: 3 })).toBe(false);
  });

  it.each(DEFAULT_SETTINGS.closedStages)(
    'should leave deals in stage %s alone',
    (stage) => {
      expect(isQuiet({ stage })).toBe(false);
    },
  );

  it('should still chase a deal without a stage', () => {
    expect(isQuiet({ stage: null })).toBe(true);
  });
});

describe('isUndecidedQuote', () => {
  const isUndecided = (overrides: Partial<Quote>) =>
    isUndecidedQuote(buildQuote(overrides), DEFAULT_SETTINGS, NOW);

  it('should count a quote from exactly 7 days after it was sent', () => {
    expect(isUndecided({ quoteSentAt: daysBefore(7) })).toBe(true);
    expect(
      isUndecided({ quoteSentAt: daysBefore(7 - ONE_SECOND_IN_DAYS) }),
    ).toBe(false);
  });

  it('should count a quote whether or not it was chased', () => {
    expect(
      isUndecided({ quoteFollowUps: 1, lastFollowUpAt: daysBefore(0) }),
    ).toBe(true);
    expect(isUndecided({ quoteFollowUps: 3 })).toBe(true);
  });

  it('should leave out deals that are won, lost or have no quote', () => {
    expect(isUndecided({ stage: 'CUSTOMER' })).toBe(false);
    expect(isUndecided({ stage: 'LOST' })).toBe(false);
    expect(isUndecided({ quoteSentAt: null })).toBe(false);
  });
});

describe('summarizeQuotes', () => {
  it('should keep currencies apart', () => {
    const inDollars = (amountMicros: number) =>
      buildQuote({ amount: { amountMicros, currencyCode: 'USD' } });

    expect(
      summarizeQuotes([
        inDollars(1_500_000_000),
        buildQuote({
          amount: { amountMicros: 900_000_000, currencyCode: 'EUR' },
        }),
        inDollars(2_000_000_000),
      ]),
    ).toEqual({
      count: 3,
      totals: [
        { currencyCode: 'EUR', amountMicros: 900_000_000 },
        { currencyCode: 'USD', amountMicros: 3_500_000_000 },
      ],
    });
  });

  it('should count quotes without an amount and add nothing for them', () => {
    expect(
      summarizeQuotes([
        buildQuote({ amount: null }),
        buildQuote({ amount: { amountMicros: null, currencyCode: 'USD' } }),
      ]),
    ).toEqual({ count: 2, totals: [] });
  });

  it('should return zero for an empty list', () => {
    expect(summarizeQuotes([])).toEqual({ count: 0, totals: [] });
  });
});
