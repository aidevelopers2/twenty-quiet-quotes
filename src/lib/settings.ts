import { type QuietQuotesSettings } from 'src/lib/quiet-quotes';

export const DEFAULT_SETTINGS: QuietQuotesSettings = {
  quietAfterDays: 7,
  maxFollowUps: 3,
  closedStages: ['CUSTOMER', 'WON', 'LOST', 'CLOSED_WON', 'CLOSED_LOST'],
};

const readNumber = (value: string | undefined, fallback: number) => {
  const number = Number.parseFloat(value ?? '');

  return Number.isFinite(number) ? number : fallback;
};

// Accepts the label a person sees ("Closed won") as well as the API value.
const toStageValue = (stage: string) =>
  stage.trim().toUpperCase().replace(/\s+/g, '_');

export const readSettings = (
  environment: NodeJS.ProcessEnv,
): QuietQuotesSettings => {
  const closedStages: string[] = environment.CLOSED_STAGES
    ? JSON.parse(environment.CLOSED_STAGES)
    : DEFAULT_SETTINGS.closedStages;

  return {
    // Never less than a day, so two runs on one day cannot chase a quote twice.
    quietAfterDays: Math.max(
      1,
      readNumber(environment.QUIET_AFTER_DAYS, DEFAULT_SETTINGS.quietAfterDays),
    ),
    maxFollowUps: readNumber(
      environment.MAX_FOLLOW_UPS,
      DEFAULT_SETTINGS.maxFollowUps,
    ),
    closedStages: closedStages.map(toStageValue),
  };
};
