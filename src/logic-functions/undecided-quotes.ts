import { CoreApiClient } from 'twenty-client-sdk/core';
import { defineLogicFunction, HTTPMethod } from 'twenty-sdk/define';

import { UNDECIDED_QUOTES_PATH } from 'src/constants/undecided-quotes-path';
import { findUndecidedQuotes } from 'src/lib/find-quotes';
import { summarizeQuotes } from 'src/lib/quiet-quotes';
import { readSettings } from 'src/lib/settings';

const handler = async () =>
  summarizeQuotes(
    await findUndecidedQuotes(
      new CoreApiClient(),
      readSettings(process.env),
      new Date(),
    ),
  );

export default defineLogicFunction({
  universalIdentifier: 'e76b4115-7162-4e62-a2d6-b1b0b6c1ffa3',
  name: 'undecided-quotes',
  description:
    'Counts the quotes still waiting for a yes or no and adds up their amounts, one total per currency.',
  timeoutSeconds: 30,
  handler,
  httpRouteTriggerSettings: {
    path: UNDECIDED_QUOTES_PATH,
    httpMethod: HTTPMethod.GET,
    isAuthRequired: true,
  },
});
