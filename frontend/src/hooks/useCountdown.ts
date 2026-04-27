// src/hooks/useCountdown.ts
import { useState, useEffect } from 'react';

export function useCountdown(endTime: bigint) {
  const [remaining, setRemaining] = useState<number>(0);

  useEffect(() => {
    const endMs = Number(endTime) * 1000;

    const tick = () => {
      const diff = endMs - Date.now();
      setRemaining(Math.max(0, Math.floor(diff / 1000)));
    };

    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [endTime]);

  const hours = Math.floor(remaining / 3600);
  const minutes = Math.floor((remaining % 3600) / 60);
  const seconds = remaining % 60;

  return {
    remaining,
    hours,
    minutes,
    seconds,
    formatted: `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`,
    isExpired: remaining === 0,
  };
}
