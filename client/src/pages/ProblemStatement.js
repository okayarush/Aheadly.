import React from 'react';
import styled from 'styled-components';
import { Link } from 'react-router-dom';
import { FiArrowRight } from 'react-icons/fi';
import { TbBed, TbFolders, TbMessageReport, TbRadar2 } from 'react-icons/tb';
import { T } from '../cue/theme';
import { PageHead, Panel, Section } from '../cue/Page';
import { PROBLEMS } from '../cue/content';
import { usePresent } from '../cue/present';

const ICONS = [TbFolders, TbRadar2, TbMessageReport, TbBed];
const Card = styled(Panel)`padding: 24px; display: flex; flex-direction: column; .i { width: 54px; height: 54px; border-radius: 17px; display: grid; place-items: center; background: ${T.actionSoft}; color: ${T.action}; } h2 { font-size: 22px; font-weight: 700; letter-spacing: -.022em; line-height: 1.2; margin: 18px 0 6px; } > p { font-size: 15px; line-height: 1.5; color: ${T.grey}; } dl { display: grid; gap: 1px; margin: 18px 0; border-radius: 15px; overflow: hidden; background: ${T.line}; box-shadow: 0 0 0 1px ${T.line}; } dl div { background: ${T.surface}; padding: 13px 15px; } dt { font-size: 13px; font-weight: 600; color: ${T.grey}; display: flex; gap: 8px; align-items: center; } dt::before { content: ''; width: 9px; height: 9px; border-radius: 50%; background: ${T.good}; } div + div dt::before { background: none; border: 1.5px dashed ${T.grey}; } dd { font-size: 15px; line-height: 1.45; margin-top: 3px; } .go { margin-top: auto; display: flex; flex-wrap: wrap; gap: 8px; } .go a { display: inline-flex; align-items: center; gap: 7px; min-height: 40px; padding: 0 14px; border-radius: 12px; background: ${T.actionSoft}; color: ${T.action}; font-size: 14px; font-weight: 600; text-decoration: none; svg { transition: transform 220ms; } } .go a:hover svg { transform: translateX(3px); }`;

export default function ProblemStatement() {
  const present = usePresent();
  return (
    <>
      <PageHead><h1>Scope and status</h1><p>The four problems CUE addresses, what CUE does today<span data-fine> and what is planned</span>. Based on the Smart India Hackathon 2026 problem statement for Solapur.</p></PageHead>
      <Section><div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(400px, 100%), 1fr))', gap: 12 }}>{PROBLEMS.map((p, i) => { const I = ICONS[i]; return (
        <Card as="article" key={p.t}><span className="i"><I size={29} aria-hidden="true" /></span><h2>{p.t}</h2><p>{p.q}</p><dl><div><dt>Available<span data-fine>&nbsp;in this demonstration</span></dt><dd>{present ? p.now.replace(/, (both with illustrative values|with demonstration data)/, '') : p.now}</dd></div><div data-fine><dt>Planned</dt><dd>{p.next}</dd></div></dl><div className="go">{p.links.map(([to, t]) => <Link key={to} to={to}>{t}<FiArrowRight size={15} aria-hidden="true" /></Link>)}</div></Card>); })}</div></Section>
    </>
  );
}
