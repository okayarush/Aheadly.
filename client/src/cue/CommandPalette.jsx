import React, { useEffect, useMemo, useRef, useState } from 'react';
import styled from 'styled-components';
import { useNavigate } from 'react-router-dom';
import { FiSearch, FiMap, FiArrowRight, FiMessageSquare, FiSunrise, FiVolume2, FiLayers } from 'react-icons/fi';
import { Dialog } from './ui';
import { C, RISK } from './tokens';
import { WARDS } from './map/wardModel';
import { sound } from './sound';

export const openPalette = () => window.dispatchEvent(new Event('cue-open-palette'));

const Field = styled.div`display: flex; align-items: center; gap: 12px; padding: 0 20px; border-bottom: 1px solid ${C.line};
  input { flex: 1; min-width: 0; border: 0; background: transparent; font-size: 19px; font-weight: 600; padding: 20px 0; letter-spacing: -0.02em; }
  input:focus-visible { outline: none; box-shadow: none; } input::placeholder { color: ${C.grey}; }`;
const List = styled.ul`list-style: none; max-height: 52vh; overflow-y: auto; padding: 8px 0;`;
const Group = styled.li`padding: 12px 20px 6px; font-size: 11px; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; color: ${C.grey};`;
const Item = styled.li`display: flex; align-items: center; gap: 12px; padding: 11px 20px; cursor: pointer; font-weight: 600; font-size: 15px;
  background: ${(p) => (p.$on ? C.ink : 'transparent')}; color: ${(p) => (p.$on ? C.cream : C.ink)};
  .r { margin-left: auto; font-weight: 800; display: flex; align-items: center; gap: 8px; font-variant-numeric: tabular-nums; }
  i { width: 10px; height: 10px; display: block; }`;

const PAGES = [
  ['Ward map', '/digital-twin'], ['Action planner', '/intervention-planner'], ['Forecast and replay', '/FutureOverview'], ['Policy brief', '/policy-brief'],
  ['How it works', '/dashboard'], ['The problem', '/problem-statement'], ['Data sources', '/data-sources'], ['Satellite layers', '/satellite-intelligence'], ['Scientific basis', '/scientific-validation'],
  ['Hospital portal', '/hospital'], ['Community portal', '/community'], ['ASHA field portal', '/asha-welcome'], ['Home', '/'],
];
const LAYERS = [['Health Risk Index', 'hri'], ['Disease signals', 'disease'], ['Community reports', 'community'], ['Urban heat', 'heat'], ['Water stagnation', 'stagnation'], ['Vegetation (NDVI)', 'ndvi']];

export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [at, setAt] = useState(0);
  const nav = useNavigate();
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
    const all = [
      { g: 'Actions', t: 'Open the morning brief', i: FiSunrise, run: go('/digital-twin', { brief: true }) },
      { g: 'Actions', t: 'Ask the assistant', i: FiMessageSquare, run: () => { if (!document.querySelector('[data-cue-copilot]')) nav('/digital-twin'); setTimeout(() => window.dispatchEvent(new CustomEvent('aheadly-open-copilot')), 350); } },
      { g: 'Actions', t: 'Turn sound on or off', i: FiVolume2, run: () => sound.toggle() },
      ...WARDS.map((w) => ({ g: 'Wards', t: w.label ? `${w.no}, ${w.label}` : w.no, i: FiMap, r: w, run: go('/digital-twin', { ward: w.id }) })),
      ...PAGES.map(([t, to]) => ({ g: 'Go to', t, i: FiArrowRight, run: go(to) })),
      ...LAYERS.map(([t, l]) => ({ g: 'Map layers', t, i: FiLayers, run: go('/digital-twin', { layer: l }) })),
    ];
    const s = q.trim().toLowerCase();
    if (!s) return [...all.filter((x) => x.g === 'Actions'), ...all.filter((x) => x.g === 'Wards').slice(0, 5), ...all.filter((x) => x.g === 'Go to')];
    return all.filter((x) => s.split(/\s+/).every((p) => `${x.g} ${x.t}`.toLowerCase().includes(p)));
  }, [q, nav]);

  useEffect(() => { const el = list.current && list.current.querySelector('[aria-selected="true"]'); if (el) el.scrollIntoView({ block: 'nearest' }); }, [at]);
  const run = (x) => { setOpen(false); sound.play('tick'); x.run(); };
  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setAt((a) => Math.min(items.length - 1, a + 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setAt((a) => Math.max(0, a - 1)); }
    if (e.key === 'Enter' && items[at]) { e.preventDefault(); run(items[at]); }
  };
  return (
    <Dialog open={open} onClose={() => setOpen(false)} label="Command palette" width={600} top bare>
      <Field><FiSearch size={20} aria-hidden="true" />
        <input data-autofocus value={q} onChange={(e) => { setQ(e.target.value); setAt(0); }} onKeyDown={onKey} placeholder="Find a ward, page or layer" role="combobox" aria-expanded="true" aria-controls="cue-cmd" aria-label="Find a ward, page or layer" aria-activedescendant={items[at] ? `cue-cmd-${at}` : undefined} />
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
        {!items.length && <Group role="presentation">Nothing matches. Try a ward number.</Group>}
      </List>
    </Dialog>
  );
}
