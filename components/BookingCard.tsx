'use client';

import { useLayoutEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
import {
  bookingStatus,
  compactRange,
  displayTitle,
} from '@/lib/display';

type Props = {
  customerName: string;
  startISO: string;
  endISO: string;
  nowMs: number;
  merged: boolean;
  short: boolean;
  tight: boolean;
  geom: CSSProperties;
};

export function BookingCard({
  customerName,
  startISO,
  endISO,
  nowMs,
  merged,
  short,
  tight,
  geom,
}: Props) {
  const status = bookingStatus(startISO, endISO, nowMs);
  const className = [
    'booking',
    status,
    merged ? 'merged' : null,
    short ? 'short' : null,
    tight ? 'tight' : null,
  ]
    .filter(Boolean)
    .join(' ');

  const nameRef = useRef<HTMLDivElement>(null);
  const whenRef = useRef<HTMLDivElement>(null);

  // For short cards, hide the time row whenever the customer name's
  // natural width (scrollWidth) exceeds its rendered width
  // (clientWidth). That means the name is being truncated and would
  // crowd the time off the row. Non-short cards always show both.
  useLayoutEffect(() => {
    const when = whenRef.current;
    const name = nameRef.current;
    if (!when || !name) return;
    if (!short) {
      when.style.display = '';
      return;
    }
    const measure = () => {
      when.style.display = '';
      // Reading scrollWidth flushes layout in modern browsers.
      if (name.scrollWidth > name.clientWidth + 1) {
        when.style.display = 'none';
      }
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [short, customerName, startISO, endISO]);

  return (
    <div className={className} style={geom}>
      <div className="b-text">
        <div className="b-name" ref={nameRef}>
          {displayTitle(customerName)}
        </div>
        <div className="b-when" ref={whenRef}>
          {compactRange(startISO, endISO)}
        </div>
      </div>
    </div>
  );
}
