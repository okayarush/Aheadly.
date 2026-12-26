import React from 'react';
import { T } from './theme';

// Shown above every screen, so no figure can be read as a live municipal record.
export default function DemoBar() {
  return <div data-fine role="region" aria-label="Demonstration notice" className="no-print" style={{ background: 'var(--t-bar, #FFF6DF)', borderBottom: '1px solid var(--t-bar-line, #E5CF94)', color: T.ink, fontSize: 13, lineHeight: 1.45, padding: '6px 16px', textAlign: 'center', flexShrink: 0 }}><b style={{ fontWeight: 600 }}>Demonstration system.</b> Figures are illustrative unless marked measured or modelled. Not for operational use.</div>;
}
