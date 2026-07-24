import { NextResponse } from 'next/server';
import { DISPLAY_FIELDS } from '@/lib/display';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const revalidate = 60;

// DEMO MODE: this portfolio build serves fabricated bookings so the lobby
// display renders without the live Skedda iCal feed. In the real client build
// this route parsed the venue's iCal feed, rolled a 6-hour window, deduped,
// and split multi-space bookings. No real customer data here.

const TZ = 'America/New_York';
const WINDOW_HOURS = 6;

function fmtLocal(d: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: TZ,
  }).format(d);
}

const CUSTOMERS = [
  'Riverside FC', 'Sunday League', 'Coastal United', 'Youth Academy U12',
  'Northside Strikers', 'Metro Futsal', 'Adult Pickup', 'Rovers SC',
  'Lightning U10', 'Weekend Warriors', 'City Rangers', 'Harbor United',
];

export async function GET() {
  const now = new Date();
  const start = new Date(now);
  start.setMinutes(0, 0, 0); // floor to the hour
  const end = new Date(start.getTime() + WINDOW_HOURS * 3600 * 1000);

  // Deterministic-ish fabricated bookings across the four fields.
  const blocks: Array<{
    uid: string; customerName: string; field: string;
    startISO: string; endISO: string; startLocal: string; endLocal: string;
  }> = [];
  let uid = 1;
  let c = 0;
  DISPLAY_FIELDS.forEach((field, fi) => {
    // stagger each field's bookings so the grid looks busy but varied
    let cursor = new Date(start.getTime() + (fi % 2) * 30 * 60 * 1000);
    while (cursor.getTime() < end.getTime() - 30 * 60 * 1000) {
      const durMin = [60, 90, 60, 120][(uid + fi) % 4];
      const bEnd = new Date(cursor.getTime() + durMin * 60 * 1000);
      if (bEnd.getTime() > end.getTime()) break;
      // leave an occasional gap
      if ((uid + fi) % 5 !== 0) {
        blocks.push({
          uid: `demo-${uid}`,
          customerName: CUSTOMERS[c % CUSTOMERS.length],
          field,
          startISO: cursor.toISOString(),
          endISO: bEnd.toISOString(),
          startLocal: fmtLocal(cursor),
          endLocal: fmtLocal(bEnd),
        });
        c++;
      }
      uid++;
      cursor = new Date(bEnd.getTime() + (uid % 3 === 0 ? 30 : 0) * 60 * 1000);
    }
  });

  blocks.sort((a, b) => new Date(a.startISO).getTime() - new Date(b.startISO).getTime());

  return NextResponse.json({
    generatedAt: now.toISOString(),
    windowStartISO: start.toISOString(),
    windowEndISO: end.toISOString(),
    windowHours: WINDOW_HOURS,
    fields: [...DISPLAY_FIELDS],
    blocks,
  });
}
