import { useEffect, useState } from 'react';

/** Returns how much the total has changed lately, or 0 once it has been still for a while. */
export function useRecentChange(total: number, visibleMs: number): number {
  const [settledTotal, setSettledTotal] = useState(total);

  useEffect(() => {
    const timer = setTimeout(() => setSettledTotal(total), visibleMs);
    return () => clearTimeout(timer);
  }, [total, visibleMs]);

  return total - settledTotal;
}
