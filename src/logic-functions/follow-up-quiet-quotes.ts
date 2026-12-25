import { CoreApiClient } from 'twenty-client-sdk/core';
import { defineLogicFunction } from 'twenty-sdk/define';
import { RetryableLogicFunctionError } from 'twenty-sdk/logic-function';

import { FOLLOW_UP_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { followUpQuietQuotes } from 'src/lib/follow-up-quiet-quotes';
import { readSettings } from 'src/lib/settings';

const ONE_HOUR_IN_MILLISECONDS = 60 * 60 * 1000;

const handler = async () => {
  try {
    return await followUpQuietQuotes(
      new CoreApiClient(),
      readSettings(process.env),
      new Date(),
    );
  } catch (error) {
    // The job is safe to repeat, so let Twenty try again a little later.
    throw new RetryableLogicFunctionError(
      `Could not finish the follow-ups. ${error}`,
    );
  }
};

export default defineLogicFunction({
  universalIdentifier: FOLLOW_UP_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'follow-up-quiet-quotes',
  description:
    'Every morning, adds a follow-up task for each quote nobody has chased.',
  timeoutSeconds: 300,
  handler,
  cronTriggerSettings: {
    pattern: '0 7 * * *',
    spreadMs: ONE_HOUR_IN_MILLISECONDS,
  },
});
