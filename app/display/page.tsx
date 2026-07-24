'use client';

import { useEffect, useState } from 'react';
import { BrandStrip } from '@/components/BrandStrip';
import { ScheduleGrid } from '@/components/ScheduleGrid';
import { settings } from '@/config/settings';
import './display.css';

type WindowResponse = {
  generatedAt: string;
  windowStartISO: string;
  windowEndISO: string;
  windowHours: number;
  fields: string[];
  blocks: {
    uid: string;
    customerName: string;
    field: string;
    startISO: string;
    endISO: string;
    startLocal: string;
    endLocal: string;
  }[];
};

export default function DisplayPage() {
  const [data, setData] = useState<WindowResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch('/api/bookings/window', { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = (await res.json()) as WindowResponse;
        if (!cancelled) {
          setData(json);
          setError(null);
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      }
    }
    load();
    const id = setInterval(load, settings.display.refreshIntervalMs);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  return (
    <main className="display">
      <BrandStrip />
      {error && !data ? (
        <div
          style={{
            padding: '12px 24px',
            color: '#e02424',
            fontStyle: 'italic',
          }}
        >
          Loading bookings… ({error})
        </div>
      ) : null}
      {data ? (
        <ScheduleGrid
          windowStartISO={data.windowStartISO}
          windowEndISO={data.windowEndISO}
          windowHours={data.windowHours}
          fields={data.fields}
          blocks={data.blocks}
        />
      ) : null}
    </main>
  );
}
