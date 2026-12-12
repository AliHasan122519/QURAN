/**
 * Pins: a text (an ayah, a hadith, a verse, a saying…) that the user pins in its own tab stays there above the results while other things are searched. Kept on the device, per tab; what is kept is the
 * text itself as it was shown, never altered.
 */
import { useCallback, useEffect, useState } from 'react';
const KEYS = { pin: 'qs-pins:', fav: 'qs-favs:' };
const read = <T,>(key: string): T[] => { try { const s = localStorage.getItem(key); const v = s ? JSON.parse(s) : []; return Array.isArray(v) ? v : []; } catch { return []; } };
export function usePins<T>(tab: string, idOf: (x: T) => string, kind: 'pin' | 'fav' = 'pin') {
  const key = KEYS[kind] + tab;
  const [pins, setPins] = useState<T[]>(() => read<T>(key));
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(pins)); } catch { /* no storage */ } }, [key, pins]);
  const has = useCallback((x: T) => pins.some((p) => idOf(p) === idOf(x)), [pins, idOf]);
  const toggle = useCallback((x: T) => setPins((p) => (p.some((y) => idOf(y) === idOf(x)) ? p.filter((y) => idOf(y) !== idOf(x)) : [x, ...p])), [idOf]);
  return { pins, has, toggle };
}
