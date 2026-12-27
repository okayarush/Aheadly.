import React from 'react';
import { useNavigate } from 'react-router-dom';
import { TbBed, TbBuildingHospital, TbPlugConnected, TbReportMedical } from 'react-icons/tb';
import Welcome from '../cue/Welcome';
import FhirAdapter from '../cue/FhirAdapter';
import { Rows, Section, Split } from '../cue/Page';

const CHAIN = [['You report one dengue case', 'From Ward 12.'], ['CUE reviews the ward', 'Surface heat, standing water and resident reports nearby.'], ['The index is updated', 'When several indicators rise together, the ward is flagged.'], ['The municipal office is notified', 'A team can respond before cases increase.']];

export default function HospitalOnboarding() {
  const navigate = useNavigate(); const enter = () => navigate('/hospital-reporting');
  const toSetup = () => { const el = document.getElementById('adapter-setup'); if (!el) return; el.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); el.focus({ preventScroll: true }); };

  return (
    <Welcome Icon={TbBuildingHospital} title="Hospital portal" text="For hospital administrators, laboratory staff and records officers. Record cases, monitor beds and stock, and prepare shift handovers." cta="Open hospital overview" onEnter={enter}
      tasks={[{ Icon: TbReportMedical, t: 'Report cases', d: 'Log a diagnosis, department and severity.', go: enter }, { Icon: TbBed, t: 'Track beds and stock', d: 'Review occupancy and items below reorder level.', go: enter }, { Icon: TbPlugConnected, t: 'Connect your hospital system', d: 'See how the CUE FHIR R4 Adapter is set up.', go: toSetup }]}>
      <FhirAdapter />
      <Section><Split><h2>How a case report would be used</h2><Rows as="ol">{CHAIN.map(([a, b]) => <li key={a}><h3>{a}</h3><p>{b}</p></li>)}</Rows></Split></Section>
    </Welcome>
  );
}
