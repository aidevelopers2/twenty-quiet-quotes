const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;

export type Quote = {
  id: string;
  name?: string | null;
  stage?: string | null;
  amount?: {
    amountMicros?: number | null;
    currencyCode?: string | null;
  } | null;
  ownerId?: string | null;
  quoteSentAt?: string | null;
  quoteFollowUps: number;
  lastFollowUpAt?: string | null;
};

export type QuietQuotesSettings = {
  quietAfterDays: number;
  maxFollowUps: number;
  closedStages: string[];
};

export type QuotesSummary = {
  count: number;
  totals: { currencyCode: string; amountMicros: number }[];
};

// A quote is quiet once its last contact is this old or older.
export const quietSince = (now: Date, settings: QuietQuotesSettings) =>
  new Date(now.getTime() - settings.quietAfterDays * DAY_IN_MILLISECONDS);

export const lastContactAt = ({ quoteSentAt, lastFollowUpAt }: Quote) => {
  if (!quoteSentAt) {
    return null;
  }

  const sentAt = new Date(quoteSentAt);
  const followedUpAt = lastFollowUpAt ? new Date(lastFollowUpAt) : sentAt;

  return followedUpAt > sentAt ? followedUpAt : sentAt;
};

const isClosed = ({ stage }: Quote, { closedStages }: QuietQuotesSettings) =>
  closedStages.includes(stage ?? '');

// Nobody has been in touch for a while, and there are follow-ups left.
export const isQuietQuote = (
  quote: Quote,
  settings: QuietQuotesSettings,
  now: Date,
) => {
  const lastContact = lastContactAt(quote);

  return (
    lastContact !== null &&
    lastContact <= quietSince(now, settings) &&
    quote.quoteFollowUps < settings.maxFollowUps &&
    !isClosed(quote, settings)
  );
};

// Sent a while ago and still neither won nor lost, chased or not.
export const isUndecidedQuote = (
  quote: Quote,
  settings: QuietQuotesSettings,
  now: Date,
) =>
  Boolean(quote.quoteSentAt) &&
  new Date(quote.quoteSentAt as string) <= quietSince(now, settings) &&
  !isClosed(quote, settings);

// Quotes without an amount are counted but add nothing to the totals.
export const summarizeQuotes = (quotes: Quote[]): QuotesSummary => {
  const amountMicrosByCurrency = new Map<string, number>();

  for (const { amount } of quotes) {
    if (!amount?.amountMicros || !amount.currencyCode) {
      continue;
    }

    amountMicrosByCurrency.set(
      amount.currencyCode,
      (amountMicrosByCurrency.get(amount.currencyCode) ?? 0) +
        amount.amountMicros,
    );
  }

  return {
    count: quotes.length,
    totals: [...amountMicrosByCurrency]
      .map(([currencyCode, amountMicros]) => ({ currencyCode, amountMicros }))
      .sort((a, b) => a.currencyCode.localeCompare(b.currencyCode)),
  };
};
