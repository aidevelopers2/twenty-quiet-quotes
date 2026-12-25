import { describe, expect, it, vi } from 'vitest';

import dailyJob from 'src/logic-functions/follow-up-quiet-quotes';

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: class {
    query = () => Promise.reject(new Error('Too Many Requests'));
  },
}));

const CRON_RUN = {
  retryCount: 0,
  maxRetries: 3,
  workspaceId: '00000000-0000-4000-8000-00000000000f',
  userWorkspaceId: null,
  workspaceMemberId: null,
};

describe('follow-up-quiet-quotes', () => {
  it('should ask Twenty for another try when the server turns it away', async () => {
    await expect(dailyJob.config.handler({}, CRON_RUN)).rejects.toMatchObject({
      name: 'RetryableLogicFunctionError',
      message: expect.stringContaining('Too Many Requests'),
    });
  });
});
