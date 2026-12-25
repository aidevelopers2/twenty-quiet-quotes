import {
  defineView,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
  ViewFilterOperand,
  ViewSortDirection,
} from 'twenty-sdk/define';

import {
  LAST_FOLLOW_UP_AT_FIELD_UNIVERSAL_IDENTIFIER,
  QUIET_QUOTES_VIEW_UNIVERSAL_IDENTIFIER,
  QUOTE_FOLLOW_UPS_FIELD_UNIVERSAL_IDENTIFIER,
  QUOTE_SENT_AT_FIELD_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

const OPPORTUNITY = STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.opportunity;

// A view cannot filter on "more than 7 days ago" and cannot read the app's
// settings. It shows every open quote with follow-ups left at the default
// settings, oldest first, which puts the quiet ones at the top.
export default defineView({
  universalIdentifier: QUIET_QUOTES_VIEW_UNIVERSAL_IDENTIFIER,
  name: 'Quiet quotes',
  objectUniversalIdentifier: OPPORTUNITY.universalIdentifier,
  icon: 'IconClockPause',
  fields: [
    {
      universalIdentifier: 'ead07811-d6b5-4056-b60a-f4fc242156ff',
      fieldMetadataUniversalIdentifier:
        OPPORTUNITY.fields.name.universalIdentifier,
      position: 0,
      isVisible: true,
      size: 220,
    },
    {
      universalIdentifier: '2b3d1bb2-f052-4796-a317-a9d300047a49',
      fieldMetadataUniversalIdentifier:
        OPPORTUNITY.fields.company.universalIdentifier,
      position: 1,
      isVisible: true,
      size: 160,
    },
    {
      universalIdentifier: '2be04097-002b-45d8-8c73-438966b3b91d',
      fieldMetadataUniversalIdentifier:
        OPPORTUNITY.fields.amount.universalIdentifier,
      position: 2,
      isVisible: true,
      size: 120,
    },
    {
      universalIdentifier: '8fecb6e2-8403-4d11-bfa8-a8c050dc0536',
      fieldMetadataUniversalIdentifier:
        QUOTE_SENT_AT_FIELD_UNIVERSAL_IDENTIFIER,
      position: 3,
      isVisible: true,
      size: 150,
    },
    {
      universalIdentifier: '09ceb786-4dc8-4465-89fa-ead6319c421e',
      fieldMetadataUniversalIdentifier:
        QUOTE_FOLLOW_UPS_FIELD_UNIVERSAL_IDENTIFIER,
      position: 4,
      isVisible: true,
      size: 130,
    },
    {
      universalIdentifier: '38ce5408-1d32-40ac-be3f-540e192e97a1',
      fieldMetadataUniversalIdentifier:
        LAST_FOLLOW_UP_AT_FIELD_UNIVERSAL_IDENTIFIER,
      position: 5,
      isVisible: true,
      size: 150,
    },
    {
      universalIdentifier: 'e38f3b33-1d77-47a6-a87a-21f56b5e8fef',
      fieldMetadataUniversalIdentifier:
        OPPORTUNITY.fields.owner.universalIdentifier,
      position: 6,
      isVisible: true,
      size: 140,
    },
    {
      universalIdentifier: '4f1322b9-d7ac-467c-bb76-c1948ea28d45',
      fieldMetadataUniversalIdentifier:
        OPPORTUNITY.fields.stage.universalIdentifier,
      position: 7,
      isVisible: true,
      size: 130,
    },
  ],
  filters: [
    {
      universalIdentifier: '4c8b59ac-6c21-4ea3-a5d8-9b42837b2c97',
      fieldMetadataUniversalIdentifier:
        QUOTE_SENT_AT_FIELD_UNIVERSAL_IDENTIFIER,
      operand: ViewFilterOperand.IS_IN_PAST,
      value: '',
    },
    {
      universalIdentifier: '78d3220e-0802-4758-b560-68da66371c8c',
      fieldMetadataUniversalIdentifier:
        QUOTE_FOLLOW_UPS_FIELD_UNIVERSAL_IDENTIFIER,
      operand: ViewFilterOperand.LESS_THAN_OR_EQUAL,
      value: '2',
    },
    {
      universalIdentifier: 'ce4ead25-fbc4-42ea-aa5d-fdac3d7f74b1',
      fieldMetadataUniversalIdentifier:
        OPPORTUNITY.fields.stage.universalIdentifier,
      operand: ViewFilterOperand.IS_NOT,
      value: ['CUSTOMER'],
    },
  ],
  sorts: [
    {
      universalIdentifier: '0a205170-6224-4cc6-9af5-2cce4e068818',
      fieldMetadataUniversalIdentifier:
        QUOTE_SENT_AT_FIELD_UNIVERSAL_IDENTIFIER,
      direction: ViewSortDirection.ASC,
    },
  ],
});
