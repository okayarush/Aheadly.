import React, { useState, useEffect } from "react";
import styled from "styled-components";
import { useNavigate } from "react-router-dom";
import { FiX } from "react-icons/fi";
import { plannerQueue } from "../../services/plannerState";
import { Button, IconButton } from "../../cue/ui";
import { glass } from "../../cue/theme";

const Dock = styled.div`position: fixed; bottom: 24px; left: 0; right: 0; display: flex; justify-content: center; z-index: 4000; pointer-events: none; padding: 0 16px;`;
const Pill = styled.div`pointer-events: auto; display: flex; align-items: center; gap: 12px; ${glass} border-radius: 18px; padding: 8px 8px 8px 18px; font-size: 14px; font-weight: 500; animation: cueSheetIn 420ms cubic-bezier(.2,1.2,.3,1) both;`;

const PlannerPill = () => {
  const [unconsumed, setUnconsumed] = useState(plannerQueue.getUnconsumed());
  const [dismissed, setDismissed] = useState(false);
  const navigate = useNavigate();
  useEffect(() => plannerQueue.subscribe(() => { setUnconsumed(plannerQueue.getUnconsumed()); setDismissed(false); }), []);
  const n = unconsumed.length;
  return (
    <Dock role="status">
      {n > 0 && !dismissed && (
        <Pill>
          <span>{n === 1 ? "1 ward" : `${n} wards`} added to intervention planning</span>
          <Button onClick={() => navigate("/intervention-planner")}>Open plan</Button>
          <IconButton onClick={() => setDismissed(true)} aria-label="Dismiss"><FiX size={16} /></IconButton>
        </Pill>
      )}
    </Dock>
  );
};
export default PlannerPill;
