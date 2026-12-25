import {
  defineField,
  FieldType,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';

import { LAST_FOLLOW_UP_AT_FIELD_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default defineField({
  universalIdentifier: LAST_FOLLOW_UP_AT_FIELD_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.opportunity.universalIdentifier,
  type: FieldType.DATE_TIME,
  name: 'lastFollowUpAt',
  label: 'Last follow-up on',
  description:
    'When the app last asked for a follow-up. Change it if you chased the customer yourself.',
  icon: 'IconCalendarRepeat',
  isAuditLogged: false,
});
