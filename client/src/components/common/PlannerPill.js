import React, { useState, useEffect } from "react";
import styled from "styled-components";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { FiX, FiArrowRight } from "react-icons/fi";
import { plannerQueue } from "../../services/plannerState";
import { Button, IconButton } from "../../cue/ui";
import { C, EASE } from "../../cue/tokens";

const Dock = styled.div`position: fixed; bottom: 24px; left: 0; right: 0; display: flex; justify-content: center; z-index: 4000; pointer-events: none; padding: 0 16px;`;
const Pill = styled(motion.div)`pointer-events: auto; display: flex; background: ${C.orange}; color: ${C.ink}; box-shadow: 0 0 0 3px ${C.ink};`;

const PlannerPill = () => {
  const [unconsumed, setUnconsumed] = useState(plannerQueue.getUnconsumed());
  const [dismissed, setDismissed] = useState(false);
  const navigate = useNavigate();
  useEffect(() => plannerQueue.subscribe(() => { setUnconsumed(plannerQueue.getUnconsumed()); setDismissed(false); }), []);
  const n = unconsumed.length;
  return (
    <Dock role="status">
      <AnimatePresence>
        {n > 0 && !dismissed && (
          <Pill initial={{ y: 90 }} animate={{ y: 0 }} exit={{ y: 90, opacity: 0 }} transition={{ duration: 0.32, ease: EASE.attack }}>
            <Button onClick={() => navigate("/intervention-planner")}>{n === 1 ? "1 ward" : `${n} wards`} ready to plan <FiArrowRight /></Button>
            <IconButton onClick={() => setDismissed(true)} aria-label="Dismiss"><FiX size={16} /></IconButton>
          </Pill>
        )}
      </AnimatePresence>
    </Dock>
  );
};
export default PlannerPill;
