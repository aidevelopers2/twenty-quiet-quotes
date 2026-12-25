import {
  defineApplicationRole,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';

// The daily job writes tasks under fixed ids, so that a repeated run updates a
// task instead of adding one. That takes read and update, not only create.
export default defineApplicationRole({
  universalIdentifier: '05162661-13da-4fc2-abd7-8dcb7c55f936',
  label: 'Quiet Quotes',
  description:
    'Reads deals, keeps count of their follow-ups, and writes the follow-up tasks.',
  canBeAssignedToUsers: false,
  canBeAssignedToApiKeys: false,
  recordsPermissions: {
    canReadAllRecords: false,
    canUpdateAllRecords: false,
    canSoftDeleteAllRecords: false,
    canDestroyAllRecords: false,
    objects: [
      {
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.opportunity.universalIdentifier,
        canReadAllRecords: true,
        canUpdateAllRecords: true,
        canCreateAllRecords: false,
      },
      {
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.task.universalIdentifier,
        canReadAllRecords: true,
        canUpdateAllRecords: true,
      },
      {
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.taskTarget.universalIdentifier,
        canReadAllRecords: true,
        canUpdateAllRecords: true,
      },
    ],
  },
});
