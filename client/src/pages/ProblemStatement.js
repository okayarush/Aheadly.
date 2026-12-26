import React from 'react';
import { Link } from 'react-router-dom';
import styled from 'styled-components';
import { FiArrowRight } from 'react-icons/fi';
import { C } from '../cue/tokens';
import { PageHead, Rise, Section, Split } from '../cue/Page';
import { Button } from '../cue/ui';
import { PROBLEMS } from '../cue/content';

const Links = styled.div`display: flex; flex-wrap: wrap; gap: 10px; margin-top: 22px;`;

export default function ProblemStatement() {
  return (
    <>
      <PageHead>
        <h1>Four problems. One city.</h1>
        <p>Taken from the Smart India Hackathon 2026 problem statement for Solapur. Each one lists what this demo does today and what is still planned.</p>
      </PageHead>
      {PROBLEMS.map((p, i) => (
        <Section key={p.t} $ink={i === 1}>
          <Rise>
            <Split>
              <h2>{p.t}</h2>
              <div>
                <p style={{ fontSize: 21, fontWeight: 600, letterSpacing: '-0.015em', lineHeight: 1.4 }}>{p.q}</p>
                <h3 style={{ marginTop: 28 }}>In this demo</h3><p style={{ marginTop: 0 }}>{p.now}</p>
                <h3 style={{ marginTop: 20 }}>Planned</h3><p style={{ marginTop: 0, color: i === 1 ? C.greyInk : C.grey }}>{p.next}</p>
                <Links>{p.links.map(([to, t]) => <Button key={to} as={Link} to={to} $v={i === 1 ? 'lineInk' : 'line'}>{t} <FiArrowRight aria-hidden="true" /></Button>)}</Links>
              </div>
            </Split>
          </Rise>
        </Section>
      ))}
    </>
  );
}
