import {
  defineField,
  FieldType,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';

import { QUOTE_FOLLOW_UPS_FIELD_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default defineField({
  universalIdentifier: QUOTE_FOLLOW_UPS_FIELD_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.opportunity.universalIdentifier,
  type: FieldType.NUMBER,
  name: 'quoteFollowUps',
  label: 'Quote follow-ups',
  description:
    'How many follow-ups this quote has had. Set it back to 0 to start again.',
  icon: 'IconRepeat',
  isNullable: false,
  defaultValue: 0,
  isAuditLogged: false,
});
