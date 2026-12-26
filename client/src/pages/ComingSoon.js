import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FiArrowLeft } from 'react-icons/fi';
import { PageHead } from '../cue/Page';
import { Button } from '../cue/ui';

export default function ComingSoon() {
  const navigate = useNavigate();
  return (
    <PageHead style={{ paddingTop: '18vh' }}>
      <h1>This portal is not built yet</h1>
      <p>It is on the plan. The city, hospital, community and ASHA portals are ready to try.</p>
      <div className="tags" style={{ marginTop: 28 }}><Button onClick={() => navigate('/')}>Choose a role</Button><Button $v="line" onClick={() => navigate(-1)}><FiArrowLeft aria-hidden="true" /> Go back</Button></div>
    </PageHead>
  );
}
