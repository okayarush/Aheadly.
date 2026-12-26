import React, { useEffect, useMemo, useRef, useState } from 'react';
import styled from 'styled-components';
import { useNavigate } from 'react-router-dom';
import { FiSearch, FiMap, FiArrowRight, FiMessageSquare, FiGrid, FiLayers } from 'react-icons/fi';
import { Dialog } from './ui';
import { RISK } from './tokens';
import { T } from './theme';
import { WARDS } from './map/wardModel';
import { openAsk } from './ask/open';
import { usePresent } from './present';

export const openPalette = () => window.dispatchEvent(new Event('cue-open-palette'));

const Field = styled.div`display: flex; align-items: center; gap: 12px; padding: 0 20px; border-bottom: 1px solid ${T.line};
  input { flex: 1; min-width: 0; border: 0; background: transparent; font-size: var(--t-search, 16px); font-weight: 500; color: inherit; padding: 20px 0; letter-spacing: -0.005em; }
  input:focus-visible { outline: none; box-shadow: none; } input::placeholder { color: ${T.grey}; }`;
const List = styled.ul`list-style: none; max-height: 52vh; overflow-y: auto; padding: 8px 0;`;
const Group = styled.li`padding: 12px 20px 6px; font-size: 12px; font-weight: 600; color: ${T.grey};`;
const Item = styled.li`display: flex; align-items: center; gap: 12px; padding: 11px 20px; margin: 0 var(--t-item-inset, 0); border-radius: var(--t-item-r, 0); cursor: pointer; font-weight: 600; font-size: 15px;
  background: ${(p) => (p.$on ? 'var(--t-btn, #16283A)' : 'transparent')}; color: ${(p) => (p.$on ? '#fff' : T.ink)};
  .r { margin-left: auto; font-weight: 600; display: flex; align-items: center; gap: 8px; font-variant-numeric: tabular-nums; }
  i { width: 10px; height: 10px; display: block; }`;

const PAGES = [
  ['City overview', '/overview'], ['Ward risk map', '/digital-twin'], ['Outbreak forecast', '/FutureOverview'], ['Intervention planning', '/intervention-planner'], ['Ward briefs', '/policy-brief'],
  ['Methodology', '/dashboard'], ['Data sources', '/data-sources'], ['Satellite data', '/satellite-intelligence'], ['Research basis', '/scientific-validation'], ['Scope and status', '/problem-statement'],
  ['Hospital portal', '/hospital'], ['ASHA field portal', '/asha-welcome'], ['Residents’ portal', '/community'], ['Home', '/'],
];
const LAYERS = [['Health Risk Index', 'hri'], ['Reported disease', 'disease'], ['Community reports', 'community'], ['Surface temperature', 'heat'], ['Water stagnation risk', 'stagnation'], ['Vegetation', 'ndvi']];

export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [at, setAt] = useState(0);
  const nav = useNavigate(); const present = usePresent();
  const list = useRef(null);

  useEffect(() => {
    const key = (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen((o) => !o); } };
    const show = () => setOpen(true);
    window.addEventListener('keydown', key); window.addEventListener('cue-open-palette', show);
    return () => { window.removeEventListener('keydown', key); window.removeEventListener('cue-open-palette', show); };
  }, []);
  useEffect(() => { if (open) { setQ(''); setAt(0); } }, [open]);

  const items = useMemo(() => {
    const go = (to, state) => () => nav(to, { state: { ...state, t: Date.now() } });
    // Portals and the home page do not show Ask CUE, so open the map first.
    const ask = (text) => { if (!document.querySelector('[aria-label="Ask CUE"]')) nav('/digital-twin'); openAsk(text); };
    const all = [
      { g: 'Actions', t: 'Open the city overview', i: FiGrid, run: go('/overview') },
      { g: 'Actions', t: 'Ask CUE', i: FiMessageSquare, run: () => ask() },
      ...WARDS.map((w) => ({ g: 'Wards', t: w.label ? `${w.no}, ${w.label}` : w.no, i: FiMap, r: w, run: go('/digital-twin', { ward: w.id }) })),
      ...PAGES.filter(([, to]) => !present || to !== '/problem-statement').map(([t, to]) => ({ g: 'Go to', t, i: FiArrowRight, run: go(to) })),
      ...LAYERS.map(([t, l]) => ({ g: 'Map layers', t, i: FiLayers, run: go('/digital-twin', { layer: l }) })),
    ];
    const s = q.trim().toLowerCase();
    if (!s) return [...all.filter((x) => x.g === 'Actions'), ...all.filter((x) => x.g === 'Wards').slice(0, 5), ...all.filter((x) => x.g === 'Go to')];
    const hits = all.filter((x) => s.split(/\s+/).every((p) => `${x.g} ${x.t}`.toLowerCase().includes(p)));
    return [...hits, { g: 'Ask CUE', t: q.trim(), i: FiMessageSquare, run: () => ask(q) }];
  }, [q, nav, present]);

  useEffect(() => { const el = list.current && list.current.querySelector('[aria-selected="true"]'); if (el) el.scrollIntoView({ block: 'nearest' }); }, [at]);
  const run = (x) => { setOpen(false); x.run(); };
  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setAt((a) => Math.min(items.length - 1, a + 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setAt((a) => Math.max(0, a - 1)); }
    if (e.key === 'Enter' && items[at]) { e.preventDefault(); run(items[at]); }
  };
  return (
    <Dialog open={open} onClose={() => setOpen(false)} label="Command palette" width={600} top bare>
      <Field><FiSearch size={20} aria-hidden="true" />
        <input data-autofocus value={q} onChange={(e) => { setQ(e.target.value); setAt(0); }} onKeyDown={onKey} placeholder="Find a ward or page, or ask a question" role="combobox" aria-expanded="true" aria-controls="cue-cmd" aria-label="Find a ward, page or layer" aria-activedescendant={items[at] ? `cue-cmd-${at}` : undefined} />
      </Field>
      <List ref={list} id="cue-cmd" role="listbox" aria-label="Results">
        {items.map((x, i) => (
          <React.Fragment key={x.g + x.t}>
            {(i === 0 || items[i - 1].g !== x.g) && <Group role="presentation">{x.g}</Group>}
            <Item id={`cue-cmd-${i}`} role="option" aria-selected={i === at} $on={i === at} onMouseMove={() => i !== at && setAt(i)} onClick={() => run(x)}>
              <x.i size={16} aria-hidden="true" /> {x.t}
              {x.r && <span className="r"><i style={{ background: RISK[x.r.level].color }} />{x.r.hri} {RISK[x.r.level].word}</span>}
            </Item>
          </React.Fragment>
        ))}
      </List>
    </Dialog>
  );
}
