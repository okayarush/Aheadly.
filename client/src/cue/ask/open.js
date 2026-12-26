// Opens Ask CUE from anywhere. The request waits if the current page does not show it yet.
let pending = null;
export const openAsk = (question = '') => { pending = { question }; window.dispatchEvent(new Event('cue-open-ask')); };
export const takeAsk = () => { const p = pending; pending = null; return p; };
// Wards the map should keep bright, or null for all.
export const focusWards = (detail) => window.dispatchEvent(new CustomEvent('cue-ask-focus', { detail }));
