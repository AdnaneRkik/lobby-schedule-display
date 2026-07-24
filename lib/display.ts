// Strip parens and bracket annotations Skedda appends to ATTENDEE.CN, then
// collapse repeated whitespace. The original CN is kept everywhere else
// (logs, SMS bodies, registry matching); this is purely for what shows up
// on the lobby TV.
export function displayName(name: string): string {
  return name
    .replace(/\s*\([^)]*\)/g, ' ')
    .replace(/\s*\[[^\]]*\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Title shown on a booking card. Skedda's ATTENDEE.CN sometimes embeds the
// organisation name in trailing parens ("Stevie Saka (Saka Sports)") and
// sometimes embeds field annotations ("FC Monmouth (Field 2 + 1 other)").
// Prefer the parenthetical when it looks like an org; fall back to the
// pre-paren name when it looks like a field annotation. If there's no
// parens at all, just return the name.
export function displayTitle(customerName: string): string {
  const trimmed = customerName.trim();
  const match = trimmed.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
  if (!match) return trimmed;
  const before = match[1].trim();
  const inner = match[2].trim();
  if (looksLikeFieldAnnotation(inner)) return before;
  return inner;
}

function looksLikeFieldAnnotation(text: string): boolean {
  const t = text.toLowerCase();
  // Triggers: "Field 1", "Cage 2", "Full Field", "Practice Field",
  // "Field 2 + 1 other", "Lobby", etc.
  return /\b(field|cage|cages|full\s+field|practice|lobby|\+\s*\d|other)\b/.test(
    t
  );
}

export function splitFields(field: string): string[] {
  return field
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

// The lobby display shows only the four playing pitches. Virtual
// Skedda labels expand to the columns they actually occupy; bookings
// on cages, practice field, or the lobby are dropped from the grid
// (they still exist in the iCal feed and in customer SMS).
export const DISPLAY_FIELDS = [
  'Field 1',
  'Field 2',
  'Field 3',
  'Field 4',
] as const;

export function expandToDisplayFields(field: string): string[] {
  const out = new Set<string>();
  for (const raw of splitFields(field)) {
    const norm = raw.toLowerCase().replace(/\s+/g, ' ').trim();
    if (norm === 'field a') {
      out.add('Field 1');
      out.add('Field 2');
    } else if (norm === 'field b') {
      out.add('Field 3');
      out.add('Field 4');
    } else if (norm === 'full field' || norm === 'entire facility') {
      out.add('Field 1');
      out.add('Field 2');
      out.add('Field 3');
      out.add('Field 4');
    } else if ((DISPLAY_FIELDS as readonly string[]).includes(raw)) {
      out.add(raw);
    }
    // Cages, Practice Field, Lobby, anything unknown: dropped silently
  }
  return Array.from(out).sort(
    (a, b) =>
      (DISPLAY_FIELDS as readonly string[]).indexOf(a) -
      (DISPLAY_FIELDS as readonly string[]).indexOf(b)
  );
}

export type FieldType = 'cage' | 'field' | 'full' | 'practice';

export function fieldType(field: string): FieldType {
  const f = field.toLowerCase();
  if (f.includes('cage')) return 'cage';
  if (f.includes('full')) return 'full';
  if (f.includes('practice')) return 'practice';
  return 'field';
}

export function durationLabel(startISO: string, endISO: string): string {
  const mins = Math.round(
    (new Date(endISO).getTime() - new Date(startISO).getTime()) / 60_000
  );
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function timeRemaining(endISO: string, nowMs: number): string {
  const mins = Math.max(
    0,
    Math.round((new Date(endISO).getTime() - nowMs) / 60_000)
  );
  if (mins < 60) return `${mins}m left`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m === 0 ? `${h}h left` : `${h}h ${m}m left`;
}

export function clampPct(n: number): number {
  return Math.max(0, Math.min(100, n));
}

// V3 compact-format range like "1PM – 2:30PM" or "12AM – 1PM".
// Both ends always carry their AM/PM; no space before period. Always
// formatted in America/New_York so the lobby TV reads correctly
// regardless of the rendering machine's timezone.
export function compactRange(startISO: string, endISO: string): string {
  const TZ = 'America/New_York';
  const partsOf = (iso: string): { h: number; m: number } => {
    const parts = new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: false,
      timeZone: TZ,
    }).formatToParts(new Date(iso));
    const h = Number(parts.find((p) => p.type === 'hour')?.value ?? '0');
    const m = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
    return { h: h === 24 ? 0 : h, m };
  };
  const fmt = ({ h, m }: { h: number; m: number }): string => {
    const h12 = ((h + 11) % 12) + 1;
    const mins = m === 0 ? '' : ':' + String(m).padStart(2, '0');
    const period = h >= 12 ? 'PM' : 'AM';
    return `${h12}${mins}${period}`;
  };
  return `${fmt(partsOf(startISO))} – ${fmt(partsOf(endISO))}`;
}

export type BookingStatus = 'live' | 'past' | 'future';

export function bookingStatus(
  startISO: string,
  endISO: string,
  nowMs: number
): BookingStatus {
  const s = new Date(startISO).getTime();
  const e = new Date(endISO).getTime();
  if (nowMs >= s && nowMs < e) return 'live';
  if (nowMs >= e) return 'past';
  return 'future';
}
