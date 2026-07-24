# Lobby Schedule Display

A lobby-TV display for a multi-field indoor sports facility. It shows a rolling six-hour grid of bookings across the venue's four fields, updating on its own so front-desk staff and arriving teams can see what's on now and next. Built for a real facility; this repository is a **demonstration build** running on fabricated bookings, with all client details removed.

![Lobby display](docs/01-lobby-display.png)

## The problem

The venue books its fields through Skedda, but Skedda has no lobby view and no REST API. Staff had no clean "what's happening right now" screen for the front desk, and no automated reminders for upcoming bookings. The job was two connected pieces:

1. A **lobby TV display** that always shows the next six hours across all four fields.
2. A **daily SMS reminder** system that texts each customer their booking for the day.

Skedda stays the source of truth. The only integration points it offers are a read-only iCal feed and Zapier triggers, so everything is built around those.

## This repository: the display

- **Rolling six-hour grid**, four field columns, bookings placed by time.
- **Live "now" line** that sweeps down the grid, with in-progress bookings highlighted.
- **Auto-refresh** every couple of minutes, and a large clock and date for the lobby.
- Designed for an always-on TV: high contrast, large type, no interaction needed.

In the real build the grid was fed by the venue's Skedda iCal feed, parsed into a rolling window, deduplicated, with multi-space bookings split across the right columns. In this demo the same display renders **fabricated bookings** served by a local route (`app/api/bookings/window`), so it runs with no backend.

## The wider system (described, not included here)

The same project also delivered an SMS pipeline, kept out of this demo repo:

- A daily cron reads the day's bookings from the iCal feed, joins customer names to phone numbers from a Zapier-fed Google Sheet, and sends **one consolidated SMS per customer** via Twilio, with a daily summary email via Resend.
- A weekly "open slots this week" message computes availability per field type (single / double / full field) and texts opt-in groups, with automatic STOP handling.

## Stack

Next.js (App Router) · React · TypeScript · Tailwind CSS · Google Maps-free, iCal-driven. Backend (not in this repo): Node iCal parsing, Twilio, Resend, Google Sheets, Vercel Cron.

## Run the demo

```bash
pnpm install
pnpm dev
```

Open `http://localhost:3000/display`. The grid renders on fabricated bookings with no configuration required.

## Notes

- Portfolio demonstration. Client name, real customer data, phone numbers, and live credentials have all been removed. Bookings are generated and fictitious.
- Never commit `.env` files or API keys.
