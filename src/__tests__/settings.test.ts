import { describe, expect, it } from 'vitest';

import { DEFAULT_SETTINGS, readSettings } from 'src/lib/settings';

describe('readSettings', () => {
  it('should use the defaults when nothing is set', () => {
    expect(readSettings({})).toEqual(DEFAULT_SETTINGS);
  });

  it('should read what an admin has set', () => {
    expect(
      readSettings({
        QUIET_AFTER_DAYS: '14',
        MAX_FOLLOW_UPS: '5',
        CLOSED_STAGES: '["SIGNED","DEAD"]',
      }),
    ).toEqual({
      quietAfterDays: 14,
      maxFollowUps: 5,
      closedStages: ['SIGNED', 'DEAD'],
    });
  });

  it('should fall back to the defaults when a number is empty or unreadable', () => {
    expect(
      readSettings({ QUIET_AFTER_DAYS: '', MAX_FOLLOW_UPS: 'three' }),
    ).toEqual(DEFAULT_SETTINGS);
  });

  it('should never wait less than a day', () => {
    expect(readSettings({ QUIET_AFTER_DAYS: '0' }).quietAfterDays).toBe(1);
  });

  it('should allow 0 follow-ups, which switches the daily job off', () => {
    expect(readSettings({ MAX_FOLLOW_UPS: '0' }).maxFollowUps).toBe(0);
  });

  it('should accept stage names the way people see them', () => {
    expect(
      readSettings({ CLOSED_STAGES: '["Closed won", " lost "]' }).closedStages,
    ).toEqual(['CLOSED_WON', 'LOST']);
  });
});
