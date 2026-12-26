import React, { useState } from 'react';
import styled from 'styled-components';
import { TbStethoscope, TbTrash, TbVaccine } from 'react-icons/tb';
import { useNavigate } from 'react-router-dom';
import CommunityLayout from '../components/layout/CommunityLayout';
import { RISK } from '../cue/tokens';
import { T } from '../cue/theme';
import StaticField from '../cue/map/StaticField';
import { useGeo } from '../cue/WardShape';
import { Tile, Tiles } from '../cue/Welcome';
import { PageHead, Panel, Section, TableWrap } from '../cue/Page';
import { savedWard } from '../cue/Form';
import { IllustrativeTag, RiskBadge } from '../cue/ui';
import { WARDS, hriValues, wardById, wardName } from '../cue/map/wardModel';

const ACTIONS = [['Report uncollected garbage or standing water', '/community-sanitation', 'Open the report form', TbTrash], ['Check that family vaccinations are up to date', '/vaccinations', 'View vaccination records', TbVaccine], ['Seek early advice for a fever', '/community-symptoms', 'Open symptom guidance', TbStethoscope]];

const SCORES = hriValues();
const Two = styled.div`display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 12px; align-items: start; .map { height: 430px; } .stick { position: sticky; top: 80px; } @media (max-width: 860px) { grid-template-columns: minmax(0, 1fr); .stick { position: static; } .map { height: 330px; } }`;

export default function WardStatus() {
  const mine = savedWard(); const navigate = useNavigate(); const geo = useGeo(); const [hot, setHot] = useState(null); const w = wardById[hot || mine] || WARDS[0];
  return (
    <CommunityLayout>
      <PageHead><h1>Ward health status</h1><p>Health Risk Index for every ward, from 0 to 100. A lower value means lower risk.</p><div className="tags"><IllustrativeTag>Illustrative values</IllustrativeTag></div></PageHead>
      <Section><Two>
        <Panel className="stick"><header><h2>{w.id === mine ? 'Your ward: ' : ''}{wardName(w.id)}</h2><RiskBadge level={w.level}>{w.hri}, {RISK[w.level].word.toLowerCase()}</RiskBadge></header><div className="map"><StaticField geo={geo} values={SCORES} selected={mine} hover={hot} onHover={setHot} pad={18} label="Map of 16 wards coloured by Health Risk Index, with your ward outlined. The table has the same values." /></div></Panel>
        <TableWrap tabIndex={0} role="region" aria-label="Table by ward"><table><thead><tr><th scope="col">Ward</th><th scope="col" className="num">HRI</th><th scope="col">Risk level</th></tr></thead><tbody>
          {[...WARDS].sort((a, b) => (b.id === mine) - (a.id === mine) || a.hri - b.hri).map((x) => <tr key={x.id} className={hot === x.id ? 'hot' : ''} onMouseEnter={() => setHot(x.id)} onMouseLeave={() => setHot(null)} style={x.id === mine ? { background: T.actionSoft } : undefined}><th scope="row" className="wrap">{wardName(x.id)}{x.id === mine && ', your ward'}</th><td className="num">{x.hri}</td><td><RiskBadge level={x.level} /></td></tr>)}
        </tbody></table></TableWrap>
      </Two></Section>
      <Section><h2 style={{ marginBottom: 14 }}>How residents can reduce risk</h2><Tiles>{ACTIONS.map(([a, to, c, I]) => <Tile key={to} Icon={I} title={a} text={c} onClick={() => navigate(to)} />)}</Tiles></Section>
    </CommunityLayout>
  );
}
