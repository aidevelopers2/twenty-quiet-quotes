import {
  defineNavigationMenuItem,
  NavigationMenuItemType,
} from 'twenty-sdk/define';

import { QUIET_QUOTES_VIEW_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default defineNavigationMenuItem({
  universalIdentifier: '50e2f149-a98d-4bff-ae8a-15e2839e40ca',
  name: 'Quiet quotes',
  icon: 'IconClockPause',
  position: 0,
  type: NavigationMenuItemType.VIEW,
  viewUniversalIdentifier: QUIET_QUOTES_VIEW_UNIVERSAL_IDENTIFIER,
});
