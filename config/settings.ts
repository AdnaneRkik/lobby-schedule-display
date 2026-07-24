export const settings = {
  timezone: process.env.APP_TIMEZONE ?? 'America/New_York',

  display: {
    windowHours: 6,
    refreshIntervalMs: 2 * 60 * 1000,
  },

  reminders: {
    cronSchedule: '0 11 * * *',
    sendTimeLocal: '07:00',
  },

  privacy: {
    anonymizeBookingNames: false,
  },
} as const;
