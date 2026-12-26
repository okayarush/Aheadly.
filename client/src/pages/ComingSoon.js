import React from 'react';
import { Link } from 'react-router-dom';
import { PageHead } from '../cue/Page';
import { Button } from '../cue/ui';

export default function ComingSoon() {
  return <PageHead><h1>Portal not available</h1><p>This portal is planned and has not been built. The municipal, hospital, ASHA and residents’ portals are available.</p><div className="tags"><Button as={Link} to="/">View all portals</Button></div></PageHead>;
}
