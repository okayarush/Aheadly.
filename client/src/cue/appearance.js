// Light or dark appearance, shared by every screen except the landing page and kept in this browser.
import { useSyncExternalStore } from 'react';

const KEY = 'cue_map_theme'; const subs = new Set();
let now = (() => { try { return localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light'; } catch { return 'light'; } })();
export const setAppearance = (v) => { now = v === 'dark' ? 'dark' : 'light'; try { localStorage.setItem(KEY, now); } catch { /* private window */ } if (document.documentElement.dataset.shell) document.documentElement.dataset.theme = now; subs.forEach((f) => f()); };
export const toggleAppearance = () => setAppearance(now === 'dark' ? 'light' : 'dark');
export const useAppearance = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => now);
