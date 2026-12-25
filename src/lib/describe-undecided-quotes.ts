import { type QuotesSummary } from 'src/lib/quiet-quotes';

const MICROS_PER_UNIT = 1_000_000;

// For example "14 undecided quotes worth $38,200".
export const describeUndecidedQuotes = (
  { count, totals }: QuotesSummary,
  locale?: string,
) => {
  if (count === 0) {
    return 'No undecided quotes';
  }

  const quotes =
    count === 1 ? '1 undecided quote' : `${count} undecided quotes`;

  if (totals.length === 0) {
    return quotes;
  }

  const amounts = totals.map(({ currencyCode, amountMicros }) =>
    new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: currencyCode,
      maximumFractionDigits: 0,
    }).format(amountMicros / MICROS_PER_UNIT),
  );

  return `${quotes} worth ${amounts.join(' + ')}`;
};
