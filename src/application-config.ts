import { defineApplication, FieldType } from 'twenty-sdk/define';

import { APPLICATION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { DEFAULT_SETTINGS } from 'src/lib/settings';

export default defineApplication({
  universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
  displayName: 'Quiet Quotes',
  description:
    "Finds quotes nobody has chased and puts a follow-up on the deal owner's list.",
  author: 'aidevelopers2',
  category: 'Sales',
  logo: 'public/logo.svg',
  applicationVariables: {
    QUIET_AFTER_DAYS: {
      universalIdentifier: '0e01c723-f95e-4cbb-9bad-25d0cca1b013',
      label: 'Days before a quote counts as quiet',
      description:
        'Counted from when the quote was sent or last followed up, whichever is later.',
      type: FieldType.NUMBER,
      value: DEFAULT_SETTINGS.quietAfterDays,
    },
    MAX_FOLLOW_UPS: {
      universalIdentifier: '0143e111-7664-4e75-b0c8-4c1535d074ad',
      label: 'Most follow-ups per quote',
      description: 'After this many, the app leaves the quote alone.',
      type: FieldType.NUMBER,
      value: DEFAULT_SETTINGS.maxFollowUps,
    },
    CLOSED_STAGES: {
      universalIdentifier: 'decb068d-969c-4282-aae8-29161d854dd5',
      label: 'Stages that mean the deal is over',
      description:
        'Deals in these stages are never followed up. Use the stage names of your own pipeline.',
      type: FieldType.ARRAY,
      value: DEFAULT_SETTINGS.closedStages,
    },
  },
});
