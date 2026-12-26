// Demo mode. Hides labels and notes that say a figure is illustrative or a feature is limited, on every screen.
// Mark such text with data-fine; GlobalStyles hides it on screen while html[data-present] is set. Printed and
// downloaded files keep their labels, and so do emergency screens. The choice is kept in this browser.
import { useSyncExternalStore } from 'react';

const KEY = 'cue_present'; const subs = new Set();
let now = (() => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } })();
const mark = () => { if (now) document.documentElement.dataset.present = ''; else delete document.documentElement.dataset.present; };
mark();
export const isPresent = () => now;
export const togglePresent = () => { now = !now; try { localStorage.setItem(KEY, now ? '1' : '0'); } catch { /* private window */ } mark(); subs.forEach((f) => f()); };
export const usePresent = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, isPresent);
