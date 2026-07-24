'use client';

import { useEffect, useState } from 'react';
import { BookingCard } from '@/components/BookingCard';
import {
  clampPct,
  DISPLAY_FIELDS,
  expandToDisplayFields,
} from '@/lib/display';

type Block = {
  uid: string;
  customerName: string;
  field: string;
  startISO: string;
  endISO: string;
  startLocal: string;
  endLocal: string;
};

type Props = {
  windowStartISO: string;
  windowEndISO: string;
  windowHours: number;
  fields: string[];
  blocks: Block[];
};

function fmtHour(d: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    hour12: true,
    timeZone: 'America/New_York',
  })
    .format(d)
    .replace(/\s/, ' ');
}

export function ScheduleGrid({
  windowStartISO,
  windowEndISO,
  windowHours,
  blocks,
}: Props) {
  const fields = DISPLAY_FIELDS as readonly string[] as string[];
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    setNowMs(Date.now());
    const id = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  const windowStart = new Date(windowStartISO).getTime();
  const windowEnd = new Date(windowEndISO).getTime();
  const windowMs = windowEnd - windowStart;
  const hours = Array.from(
    { length: windowHours },
    (_, i) => new Date(windowStart + i * 3600 * 1000)
  );

  const inWindow = nowMs !== null && nowMs >= windowStart && nowMs <= windowEnd;
  const nowPct = inWindow ? clampPct(((nowMs! - windowStart) / windowMs) * 100) : null;
  const activeHourIndex = inWindow
    ? Math.floor((nowMs! - windowStart) / 3_600_000)
    : -1;

  // Split blocks into per-column vs merged. A booking is merged if its
  // expanded fields span multiple contiguous columns; it then renders
  // once as a wide card across those columns. expandToDisplayFields
  // also strips bookings that don't touch any of the four pitches.
  const mergedBlocks: { block: Block; startCol: number; endCol: number }[] = [];
  const perColumn = new Map<string, Block[]>(fields.map((f) => [f, []]));
  blocks.forEach((block) => {
    const blockFields = expandToDisplayFields(block.field);
    if (blockFields.length === 0) return;
    const indices = blockFields
      .map((f) => fields.indexOf(f))
      .filter((i) => i >= 0)
      .sort((a, b) => a - b);
    const contiguous =
      indices.length === blockFields.length &&
      indices.every((v, i, arr) => i === 0 || v === arr[i - 1] + 1);
    if (blockFields.length > 1 && contiguous && indices.length > 0) {
      mergedBlocks.push({
        block,
        startCol: indices[0],
        endCol: indices[indices.length - 1],
      });
    } else {
      blockFields.forEach((f) => {
        if (perColumn.has(f)) perColumn.get(f)!.push(block);
      });
    }
  });

  const pctOf = (iso: string) =>
    clampPct(((new Date(iso).getTime() - windowStart) / windowMs) * 100);

  // Compact layout kicks in for <=45 min visible slices: the card
  // switches to a single-row inline (name + time, time hides at
  // runtime if the name needs the whole row) and drops vertical
  // padding to 2px. 46+ min cards have enough height to keep the
  // regular stacked layout.
  const visibleMins = (block: Block): number => {
    const s = Math.max(new Date(block.startISO).getTime(), windowStart);
    const e = Math.min(new Date(block.endISO).getTime(), windowEnd);
    return Math.round((e - s) / 60_000);
  };
  const isShort = (block: Block) => visibleMins(block) <= 45;
  const isTight = (block: Block) => visibleMins(block) <= 45;

  if (fields.length === 0) {
    return (
      <section className="schedule">
        <div
          style={{
            gridColumn: '1 / -1',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#888',
            fontStyle: 'italic',
            fontSize: 22,
          }}
        >
          No bookings in the next {windowHours} hours.
        </div>
      </section>
    );
  }

  return (
    <section className="schedule">
      <div className="gutter">
        <div className="gutter-head" />
        <div className="gutter-body">
          {hours.map((h, i) => (
            <div
              key={i}
              className={'hour' + (i === activeHourIndex ? ' active' : '')}
            >
              <span className="h-num">{fmtHour(h)}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="fields">
        {fields.map((field) => {
          const fieldBlocks = perColumn.get(field) ?? [];
          return (
            <div key={field} className="field-col">
              <div className="field-head">{field}</div>
              <div className="col-body">
                {hours.map((_, i) => (
                  <div
                    key={i}
                    className={'row-line' + (i === activeHourIndex ? ' active' : '')}
                  />
                ))}
                {nowMs !== null &&
                  fieldBlocks.map((b) => {
                    const top = pctOf(b.startISO);
                    const height = pctOf(b.endISO) - top;
                    return (
                      <BookingCard
                        key={b.uid + field}
                        customerName={b.customerName}
                        startISO={b.startISO}
                        endISO={b.endISO}
                        nowMs={nowMs}
                        merged={false}
                        short={isShort(b)}
                        tight={isTight(b)}
                        geom={{
                          top: `calc(${top}% + 5px)`,
                          height: `calc(${height}% - 10px)`,
                          left: '5px',
                          right: '5px',
                        }}
                      />
                    );
                  })}
              </div>
            </div>
          );
        })}

        {nowMs !== null && (
          <div className="merge-layer">
            <div className="merge-head-spacer" />
            <div className="merge-body">
              {mergedBlocks.map(({ block, startCol, endCol }) => {
                const cols = fields.length;
                const top = pctOf(block.startISO);
                const height = pctOf(block.endISO) - top;
                const leftPct = (startCol / cols) * 100;
                const widthPct = ((endCol - startCol + 1) / cols) * 100;
                return (
                  <BookingCard
                    key={block.uid + 'merged'}
                    customerName={block.customerName}
                    startISO={block.startISO}
                    endISO={block.endISO}
                    nowMs={nowMs}
                    merged
                    short={isShort(block)}
                    tight={isTight(block)}
                    geom={{
                      top: `calc(${top}% + 5px)`,
                      height: `calc(${height}% - 10px)`,
                      left: `calc(${leftPct}% + 5px)`,
                      width: `calc(${widthPct}% - 10px)`,
                    }}
                  />
                );
              })}
            </div>
          </div>
        )}

        {nowPct !== null && (
          <div
            className="now-line"
            style={{ top: `calc(44px + (100% - 44px) * ${nowPct / 100})` }}
            aria-hidden
          />
        )}
      </div>
    </section>
  );
}
