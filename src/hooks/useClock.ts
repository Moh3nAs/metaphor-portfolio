"use client";

import { useEffect, useState } from "react";

/**
 * Returns the current time, refreshed at the next minute boundary so clocks
 * never drift and only one timer is scheduled per consumer.
 */
export function useClock(): Date | null {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    let timer: number;
    const tick = () => {
      const current = new Date();
      setNow(current);
      const delay = 60_000 - (current.getSeconds() * 1000 + current.getMilliseconds()) + 50;
      timer = window.setTimeout(tick, delay);
    };
    tick();
    return () => window.clearTimeout(timer);
  }, []);

  return now;
}
