/**
 * Pins: a text (an ayah, a hadith, a verse, a saying…) that the user pins in its own tab stays there above the results while other things are searched. Kept on the device, per tab; what is kept is the
 * text itself as it was shown, never altered.
 */
import { useCallback, useEffect, useState } from 'react';
const KEY = 'qs-pins:';
const read = <T,>(tab: string): T[] => { try { const s = localStorage.getItem(KEY + tab); const v = s ? JSON.parse(s) : []; return Array.isArray(v) ? v : []; } catch { return []; } };
export function usePins<T>(tab: string, idOf: (x: T) => string) {
  const [pins, setPins] = useState<T[]>(() => read<T>(tab));
  useEffect(() => { try { localStorage.setItem(KEY + tab, JSON.stringify(pins)); } catch { /* no storage */ } }, [tab, pins]);
  const has = useCallback((x: T) => pins.some((p) => idOf(p) === idOf(x)), [pins, idOf]);
  const toggle = useCallback((x: T) => setPins((p) => (p.some((y) => idOf(y) === idOf(x)) ? p.filter((y) => idOf(y) !== idOf(x)) : [x, ...p])), [idOf]);
  return { pins, has, toggle };
}
