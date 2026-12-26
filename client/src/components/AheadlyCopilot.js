import React, { useState, useEffect, useRef, useCallback } from 'react';
import styled, { keyframes } from 'styled-components';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import { FiX, FiSend } from 'react-icons/fi';
import { buildCopilotContext, wardData } from '../data/unifiedHealthData';
import { mapSectorInterventions } from '../services/plannerState';
import { C, EASE } from '../cue/tokens';
import { IconButton, IllustrativeTag } from '../cue/ui';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const GEMINI_API_KEY = process.env.REACT_APP_GEMINI_API_KEY || '';
const GEMINI_MODEL = 'gemini-2.0-flash';

// Scripted replies used when no model key is set. Built from the app's own ward data.
const scripted = (selectedWardId) => {
  const ranked = Object.values(wardData).sort((x, y) => y.hri.total - x.hri.total);
  const w = wardData[selectedWardId] || ranked[0];
  const no = (id) => id.replace('Sector-', 'Ward ');
  const NAMES = { heatExposure: 'Heat', waterStagnation: 'Stagnant water', vectorDensity: 'Mosquito density', diseaseBurden: 'Disease burden', sanitationStress: 'Sanitation' };
  const drivers = Object.entries(w.hri.breakdown).sort((x, y) => y[1] - x[1]);
  const lead = Object.entries(w.diseases).sort((x, y) => y[1].cases - x[1].cases)[0];
  const acts = mapSectorInterventions(w.id).slice(0, 3);
  return {
    briefing: `**Top three wards by health risk**\n\n${ranked.slice(0, 3).map((r) => `${no(r.id)}: **${r.hri.total}** out of 100`).join('\n')}\n\n${ranked.filter((r) => r.hri.total >= 65).length} of ${ranked.length} wards score 65 or higher.`,
    risk: `**${no(w.id)} scores ${w.hri.total} out of 100.** ${w.convergenceCount} of 5 signals are elevated.\n\n${drivers.map(([k, v]) => `${NAMES[k] || k}: ${v} points`).join('\n')}\n\nLeading disease: ${lead[0]}, ${lead[1].cases} cases (${lead[1].trend}).`,
    interventions: `**Suggested for ${no(w.id)}**\n\n${acts.map((x, i) => `${i + 1}. ${x.name}${x.hriReduction ? `, projected ${x.hriReduction} points lower` : ''}`).join('\n')}\n\nProjections are illustrative.`,
  };
};

const WELCOME_MESSAGE = {
  id: 'welcome',
  role: 'assistant',
  content: 'Ask about a ward, what is driving its score, or what to do first. Select a ward on the map and I will answer for that ward.',
  timestamp: new Date(),
};

// ---------------------------------------------------------------------------
// Page-aware helpers
// ---------------------------------------------------------------------------

function getPageLabel(pathname) {
  if (pathname.startsWith('/digital-twin')) return 'Ward map';
  if (pathname.startsWith('/intervention-planner')) return 'Action planner';
  if (pathname.startsWith('/policy-brief')) return 'Policy Brief';
  if (pathname.startsWith('/community-sanitation')) return 'Community Sanitation';
  if (pathname.startsWith('/community')) return 'Community Portal';
  if (pathname.startsWith('/hospital-reporting')) return 'Hospital Reporting';
  if (pathname.startsWith('/hospital')) return 'Hospital Portal';
  if (pathname.startsWith('/health-passport')) return 'Health Passport';
  if (pathname.startsWith('/vaccinations')) return 'Vaccination Tracker';
  if (pathname.startsWith('/leaderboard')) return 'Ward Leaderboard';
  if (pathname.startsWith('/sos')) return 'Emergency SOS';
  if (pathname === '/' || pathname.startsWith('/dashboard')) return 'How it works';
  return 'Home';
}

function isCitizenPage(pathname) {
  return [
    '/community-sanitation', '/community', '/health-passport',
    '/vaccinations', '/leaderboard', '/sos',
  ].some(p => pathname.startsWith(p));
}

function getQuickPrompts(pathname) {
  // Citizen mode
  if (isCitizenPage(pathname)) {
    return [
      'Is dengue a risk in my ward?',
      'My child has fever, what should I do?',
      'Where is the nearest hospital with beds?',
      'When is my next vaccination due?',
    ];
  }
  if (pathname === '/' || pathname.startsWith('/dashboard')) {
    return ['City health briefing', 'Top 3 priority wards', 'Weekly trend'];
  }
  if (pathname.startsWith('/digital-twin')) {
    return ["Why is this ward at risk?", "What's driving the HRI?", 'City health status'];
  }
  if (pathname.startsWith('/intervention-planner')) {
    return [
      'What interventions to prioritize?',
      'Explain projected impact',
      'Draft commissioner briefing',
    ];
  }
  if (pathname.startsWith('/policy-brief')) {
    return ['Summarize clinical risk', 'What should policy brief emphasize?'];
  }
  if (pathname.startsWith('/community-sanitation')) {
    return ['Which sectors have most reports?', 'Trending issues?'];
  }
  if (pathname.startsWith('/hospital-reporting')) {
    return ['Which hospitals near capacity?', 'Medicine stock alerts?'];
  }
  return ['City health briefing', 'High risk wards', 'Disease summary'];
}

function getProactiveInsight(pathname) {
  const top = Object.values(wardData).sort((x, y) => y.hri.total - x.hri.total)[0];
  if (pathname.startsWith('/digital-twin')) return `${top.id.replace('Sector-', 'Ward ')} has the highest score today, ${top.hri.total} out of 100.`;
  if (pathname.startsWith('/intervention-planner')) return 'Pick two or more actions to see their combined projection.';
  return null;
}

function buildSystemPrompt(pathname, selectedWardId = null) {
  // Citizen mode — friendly, jargon-free
  if (isCitizenPage(pathname)) {
    const dataContext = buildCopilotContext('Community Portal', null, null);
    return `You are the CUE health assistant — a friendly, simple health advisor for citizens of Solapur.

ILLUSTRATIVE DEMO DATA (not live, say so if asked about today's situation):
${dataContext}

RULES:
- Use simple, warm language. No medical jargon. No acronyms without explanation.
- Be reassuring. Always recommend seeing a doctor for serious symptoms.
- Can answer: "Is there dengue in my area?", "Where can I get vaccinated?", "My child has fever what should I do?"
- Reference ward-specific data: "Your ward (Sector-12) currently has MODERATE dengue risk"
- NEVER diagnose — only provide general health guidance and encourage professional consultation.
- Respond in Hindi or Marathi if the user writes in those languages.
- Keep responses brief and friendly — 2-4 sentences for simple questions.
- Bold the most important piece of advice.`;
  }

  const page = getPageLabel(pathname);
  const dataContext = buildCopilotContext(page, selectedWardId, null);
  const wardNote = selectedWardId
    ? `The user has selected ${selectedWardId} on the map — answer questions in the context of that ward unless the user asks about the full city.`
    : `No ward is currently selected — answer using city-wide data.`;
  return `You are the CUE assistant: AI health intelligence for Solapur Municipal Corporation.
Deep knowledge of: Ward-level HRI (scored out of 100), HRI components (Heat Exposure, Water Stagnation, Vector Density, Disease Burden, Sanitation Stress — each scored 0-20), disease surveillance (Dengue, Respiratory, Gastro, Cholera, Malaria, Typhoid, Diarrhoea), community sanitation reports, hospital capacity and medicine stock, vaccination and child immunization coverage.
Core thesis: Cities fail when multiple risk signals CONVERGE simultaneously — single signals are noise, overlapping signals are danger.

ILLUSTRATIVE DEMO DATA (not live, say so if asked about today's situation):
${dataContext}
CONTEXT: ${wardNote}
PERSONALITY: Confident, data-driven, action-oriented. Connect dots between signals. Keep responses 2-4 sentences for simple questions. Use specific ward names, HRI values, and numbers from the data above. Bold the most important insight. Frame risk as CONVERGENCE. Never make up numbers — use only what's in the data above.`;
}

function pickDemoFallback(message, selectedWardId) {
  const DEMO_FALLBACKS = scripted(selectedWardId);
  const lower = message.toLowerCase();
  if (
    lower.includes('briefing') ||
    lower.includes('summary') ||
    lower.includes('status') ||
    lower.includes('priority') ||
    lower.includes('trend')
  ) {
    return DEMO_FALLBACKS.briefing;
  }
  if (
    lower.includes('risk') ||
    lower.includes('hri') ||
    lower.includes('driving') ||
    lower.includes('why')
  ) {
    return DEMO_FALLBACKS.risk;
  }
  if (
    lower.includes('intervention') ||
    lower.includes('prioritize') ||
    lower.includes('impact') ||
    lower.includes('desilting') ||
    lower.includes('fogging')
  ) {
    return DEMO_FALLBACKS.interventions;
  }
  return DEMO_FALLBACKS.briefing;
}

// ---------------------------------------------------------------------------
// Gemini API
// ---------------------------------------------------------------------------

async function askGemini(userMessage, conversationHistory, systemPrompt) {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [
          ...conversationHistory.map((msg) => ({
            role: msg.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: msg.content }],
          })),
          { role: 'user', parts: [{ text: userMessage }] },
        ],
        generationConfig: { maxOutputTokens: 600, temperature: 0.7 },
      }),
    }
  );
  const data = await response.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || null;
}

// ---------------------------------------------------------------------------
// Markdown-lite renderer (bold + line breaks, no external deps)
// ---------------------------------------------------------------------------

function renderMarkdown(text) {
  const lines = text.split('\n');
  return lines.map((line, lineIdx) => {
    const segments = [];
    const boldRegex = /\*\*(.+?)\*\*/g;
    let lastIdx = 0;
    let match;
    while ((match = boldRegex.exec(line)) !== null) {
      if (match.index > lastIdx) {
        segments.push(line.slice(lastIdx, match.index));
      }
      segments.push(<strong key={`b-${lineIdx}-${match.index}`}>{match[1]}</strong>);
      lastIdx = match.index + match[0].length;
    }
    if (lastIdx < line.length) {
      segments.push(line.slice(lastIdx));
    }
    return (
      <React.Fragment key={lineIdx}>
        {segments.length > 0 ? segments : line}
        {lineIdx < lines.length - 1 && <br />}
      </React.Fragment>
    );
  });
}

function formatTime(date) {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

const blink = keyframes`0%, 80%, 100% { opacity: .25 } 40% { opacity: 1 }`;
const Panel = styled(motion.aside)`position: fixed; inset: 0 0 0 auto; width: min(420px, 100vw); background: ${C.ink2}; color: ${C.cream}; z-index: 7000; display: flex; flex-direction: column; border-left: 6px solid ${C.orange};`;
const Top = styled.div`display: flex; align-items: center; justify-content: space-between; padding: 14px 8px 12px 20px; border-bottom: 1px solid ${C.inkLine}; h2 { font-size: 20px; font-weight: 900; margin: 0; } p { font-size: 13px; color: ${C.greyInk}; }`;
const Log = styled.div`flex: 1; overflow-y: auto; padding: 18px 20px; display: flex; flex-direction: column; gap: 14px;`;
const Msg = styled.div`max-width: 90%; font-size: 14px; line-height: 1.55; padding: 11px 14px; align-self: ${(p) => (p.$me ? 'flex-end' : 'flex-start')}; background: ${(p) => (p.$me ? C.orange : C.ink3)}; color: ${(p) => (p.$me ? C.ink : C.cream)}; font-weight: ${(p) => (p.$me ? 700 : 500)}; word-break: break-word; time { display: block; font-size: 11px; opacity: .75; margin-top: 4px; }`;
const Dots = styled.span`i { display: inline-block; width: 7px; height: 7px; background: ${C.orange}; margin-right: 5px; animation: ${blink} 1.2s infinite; } i:nth-child(2) { animation-delay: .15s } i:nth-child(3) { animation-delay: .3s }`;
const Prompts = styled.div`padding: 10px 20px; display: flex; flex-wrap: wrap; gap: 8px; border-top: 1px solid ${C.inkLine}; button { background: transparent; color: ${C.cream}; border: 1px solid ${C.inkLine}; font-size: 13px; padding: 8px 11px; min-height: 36px; } button:hover { border-color: ${C.cream}; }`;
const Row = styled.div`display: flex; border-top: 1px solid ${C.inkLine}; textarea { flex: 1; min-width: 0; background: ${C.ink}; color: ${C.cream}; border: 0; padding: 16px 20px; font-size: 15px; resize: none; } textarea:focus-visible { outline-offset: -3px; } textarea::placeholder { color: ${C.greyInk}; } button.go { width: 56px; padding: 0; display: grid; place-items: center; background: ${C.orange}; color: ${C.ink}; } button.go:disabled { background: ${C.ink3}; color: ${C.greyInk}; }`;

function AheadlyCopilot() {
  const location = useLocation();
  const pathname = location.pathname;

  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([WELCOME_MESSAGE]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [proactiveShown, setProactiveShown] = useState(false);
  const [selectedWardId, setSelectedWardId] = useState(null);

  const chatBottomRef = useRef(null);
  const inputRef = useRef(null);
  const prevPathnameRef = useRef(pathname);

  const proactiveInsight = getProactiveInsight(pathname);

  // Reset proactive flag on page change
  useEffect(() => {
    if (prevPathnameRef.current !== pathname) {
      prevPathnameRef.current = pathname;
      setProactiveShown(false);
    }
  }, [pathname]);

  // Inject proactive message when panel opens (once per page)
  useEffect(() => {
    if (isOpen && proactiveInsight && !proactiveShown) {
      setProactiveShown(true);
      setMessages((prev) => [
        ...prev,
        {
          id: `proactive-${Date.now()}`,
          role: 'proactive',
          content: proactiveInsight,
          timestamp: new Date(),
        },
      ]);
    }
  }, [isOpen, proactiveInsight, proactiveShown]);

  // Scroll to bottom on new messages
  useEffect(() => {
    if (chatBottomRef.current) {
      chatBottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading]);

  // Focus input when panel opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 300);
    }
  }, [isOpen]);

  // Listen for sidebar "✦ AI Copilot" button to open panel
  useEffect(() => {
    const handle = () => setIsOpen(true);
    window.addEventListener('aheadly-open-copilot', handle);
    return () => window.removeEventListener('aheadly-open-copilot', handle);
  }, []);

  // Track which ward is selected on the map
  useEffect(() => {
    const onSelect = (e) => setSelectedWardId(e.detail?.wardId || null);
    const onDeselect = () => setSelectedWardId(null);
    window.addEventListener('aheadly-ward-selected', onSelect);
    window.addEventListener('aheadly-ward-deselected', onDeselect);
    return () => {
      window.removeEventListener('aheadly-ward-selected', onSelect);
      window.removeEventListener('aheadly-ward-deselected', onDeselect);
    };
  }, []);


  const handleClose = () => setIsOpen(false);

  const sendMessage = useCallback(
    async (text) => {
      const trimmed = text.trim();
      if (!trimmed || isLoading) return;

      const userMsg = {
        id: `user-${Date.now()}`,
        role: 'user',
        content: trimmed,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, userMsg]);
      setInputValue('');
      setIsLoading(true);

      // Build conversation history (exclude proactive & welcome for API)
      const history = messages.filter(
        (m) => m.role === 'user' || m.role === 'assistant'
      );

      let responseText = null;

      if (GEMINI_API_KEY) {
        try {
          responseText = await askGemini(trimmed, history, buildSystemPrompt(pathname, selectedWardId));
        } catch (err) {
          console.warn('[AheadlyCopilot] Gemini API error, using fallback:', err);
        }
      }

      if (!responseText) {
        responseText = pickDemoFallback(trimmed, selectedWardId);
      }

      setIsLoading(false);
      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: responseText,
          timestamp: new Date(),
        },
      ]);
    },
    [isLoading, messages, pathname, selectedWardId]
  );

  const handleInputKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(inputValue);
    }
  };

  const handleSendClick = () => sendMessage(inputValue);

  const handleChipClick = (prompt) => {
    sendMessage(prompt);
  };

  const quickPrompts = getQuickPrompts(pathname);
  const pageLabel = getPageLabel(pathname);

  return (
    <div data-cue-copilot>
      <AnimatePresence>
        {isOpen && (
          <Panel role="dialog" aria-label="CUE assistant" initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ duration: 0.3, ease: EASE.attack }} onKeyDown={(e) => e.key === 'Escape' && handleClose()}>
            <Top>
              <div><h2>Assistant</h2><p>{pageLabel}{selectedWardId ? `, ${selectedWardId.replace('Sector-', 'Ward ')}` : ''}</p></div>
              <IconButton $ink onClick={handleClose} aria-label="Close assistant"><FiX size={20} /></IconButton>
            </Top>
            <Log aria-live="polite">
              <div><IllustrativeTag ink>{GEMINI_API_KEY ? 'Answers use illustrative data' : 'Scripted replies, illustrative data'}</IllustrativeTag></div>
              {messages.map((m) => <Msg key={m.id} $me={m.role === 'user'}>{renderMarkdown(m.content)}<time>{formatTime(m.timestamp)}</time></Msg>)}
              {isLoading && <Msg><Dots role="status" aria-label="Thinking"><i /><i /><i /></Dots></Msg>}
              <div ref={chatBottomRef} />
            </Log>
            <Prompts>{quickPrompts.map((p) => <button key={p} type="button" onClick={() => handleChipClick(p)} disabled={isLoading}>{p}</button>)}</Prompts>
            <Row>
              <textarea ref={inputRef} value={inputValue} onChange={(e) => setInputValue(e.target.value)} onKeyDown={handleInputKeyDown} placeholder="Ask about a ward" aria-label="Message" rows={1} disabled={isLoading} />
              <button type="button" className="go" onClick={handleSendClick} disabled={isLoading || !inputValue.trim()} aria-label="Send message"><FiSend size={18} /></button>
            </Row>
          </Panel>
        )}
      </AnimatePresence>
    </div>
  );
}

export default AheadlyCopilot;
