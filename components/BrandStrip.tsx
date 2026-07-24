'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';

function fmtTime(d: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'America/New_York',
  }).format(d);
}

function fmtBigDate(d: Date): string {
  const weekday = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    timeZone: 'America/New_York',
  }).format(d);
  const rest = new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'America/New_York',
  }).format(d);
  return `${weekday} ${rest}`.toUpperCase();
}

export function BrandStrip() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <header className="brand-strip">
      <div className="brand-left">
        <Image
          src="/venue-logo.png"
          alt="Riverside Sports"
          width={200}
          height={150}
          className="brand-logo"
          priority
        />
        <h1 className="big-date">{now ? fmtBigDate(now) : ' '}</h1>
      </div>
      <div className="big-clock">{now ? fmtTime(now) : ' '}</div>
    </header>
  );
}
