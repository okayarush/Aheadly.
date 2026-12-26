import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import styled from 'styled-components';
import toast from 'react-hot-toast';
import { FiArrowLeft, FiArrowRight, FiDownload, FiFileText, FiSend } from 'react-icons/fi';
import BoundaryService from '../services/boundaryService';
import { getSectorID } from '../utils/HospitalRegistry';
import { DiseaseDataManager } from '../utils/DiseaseDataManager';
import { formatDiseaseSignalFromData } from '../services/diseaseService';
import { rankInterventions } from '../utils/interventionLogic';
import { SECTOR_HEALTH_PROFILES } from '../services/plannerState';
import { C, FONT } from '../cue/tokens';
import Logo from '../cue/Logo';
import { PageHead } from '../cue/Page';
import { Button, Dialog, IllustrativeTag, NumberTicker, RiskBadge, Skeleton } from '../cue/ui';
import StaticField from '../cue/map/StaticField';
import { WARDS, hriValues, loadGeo, wardById, wardNo } from '../cue/map/wardModel';

const SCORES = hriValues();

const Grid = styled.div`display: grid; grid-template-columns: minmax(320px, 5fr) minmax(0, 7fr); border-top: 1px solid ${C.line}; align-items: start; @media (max-width: 1024px) { grid-template-columns: minmax(0, 1fr); }`;
const Side = styled.div`background: ${C.ink}; color: ${C.cream}; position: sticky; top: 0; height: 100vh; max-height: 640px; min-width: 0; display: flex; flex-direction: column; .map { flex: 1; min-height: 0; } .bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 16px 20px; border-top: 1px solid ${C.inkLine}; }
  @media (max-width: 1024px) { position: static; height: 440px; }`;
const Select = styled.select`&& { min-height: 44px; padding: 0 12px; font: 700 15px ${FONT}; color: ${C.cream}; background: ${C.ink2}; border: 1px solid ${C.inkLine}; border-radius: 0; min-width: 0; flex: 0 1 280px; }`;
const Body = styled.div`padding: 32px 28px 56px; min-height: 60vh; min-width: 0; h2 { font-size: clamp(30px, 4vw, 56px); font-weight: 900; letter-spacing: -0.055em; line-height: .96; margin: 0; } h3 { font-size: 24px; font-weight: 900; letter-spacing: -0.04em; margin: 44px 0 0; line-height: 1.1; } @media (max-width: 640px) { padding: 26px 16px 44px; }`;
const Lead = styled.div`display: flex; align-items: flex-end; flex-wrap: wrap; gap: 14px 24px; margin-top: 20px; .n { font-size: clamp(88px, 11vw, 168px); font-weight: 900; letter-spacing: -0.08em; line-height: .78; font-variant-numeric: tabular-nums; margin-left: -.04em; padding-right: .06em; } .m { display: grid; gap: 8px; justify-items: start; }`;
const Why = styled.p`font-size: 20px; line-height: 1.4; font-weight: 600; letter-spacing: -0.015em; max-width: 44ch; margin-top: 24px;`;
const Facts = styled.dl`display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 20px 28px; margin: 28px 0 0; div { border-top: 2px solid ${C.ink}; padding-top: 10px; } dt { font-size: 14px; color: ${C.grey}; font-weight: 600; } dd { margin: 4px 0 0; font-size: 18px; font-weight: 800; letter-spacing: -0.02em; line-height: 1.25; }`;
const Acts = styled.ol`list-style: none; padding: 0; margin: 18px 0 0; li.a { border-top: 1px solid ${C.line}; padding: 20px 0; display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px 20px; align-items: start; } li.a:first-child { border-top: 2px solid ${C.ink}; } b { font-size: 21px; font-weight: 800; letter-spacing: -0.03em; line-height: 1.15; display: block; } p { font-size: 15px; line-height: 1.5; color: ${C.grey}; margin-top: 6px; max-width: 58ch; } p.d { color: ${C.ink}; font-weight: 600; }
  @media (max-width: 640px) { li.a { grid-template-columns: 1fr; } }`;
const Bar = styled.div`display: flex; flex-wrap: wrap; gap: 10px; margin-top: 32px;`;
const Pick = styled.div`display: grid; margin-top: 28px; border-bottom: 1px solid ${C.line}; button { display: flex; align-items: baseline; gap: 18px; width: 100%; text-align: left; padding: 16px 0; background: none; border: 0; border-top: 1px solid ${C.line}; cursor: pointer; color: ${C.ink}; font: 800 20px ${FONT}; letter-spacing: -0.03em; transition: padding 240ms cubic-bezier(.16,1,.3,1), background 160ms; } button:hover { background: ${C.cream2}; padding-left: 12px; } i { font-style: normal; font-size: 40px; font-weight: 900; letter-spacing: -0.06em; width: 64px; line-height: 1; } `;

const Paper = styled.article`background: #fff; color: ${C.ink}; border: 1px solid ${C.line}; border-top: 10px solid ${C.ink}; padding: clamp(20px, 5vw, 56px); margin-top: 20px; font-size: 14px; line-height: 1.6;
  .top { display: flex; flex-wrap: wrap; gap: 16px; justify-content: space-between; align-items: flex-end; padding-bottom: 18px; border-bottom: 2px solid ${C.ink}; margin-bottom: 24px; } h2 { font-size: 34px; margin-top: 14px; } h3 { font-size: 18px; margin: 28px 0 8px; } ul { padding-left: 18px; } p + p { margin-top: 8px; }
  .scroll { overflow-x: auto; } table { width: 100%; border-collapse: collapse; margin-top: 14px; } th, td { text-align: left; vertical-align: top; padding: 9px 10px 9px 0; border-bottom: 1px solid ${C.line}; } th { font-weight: 800; border-bottom: 2px solid ${C.ink}; } .plan { border-left: 6px solid ${C.orange}; padding: 4px 0 4px 16px; margin-top: 8px; } .sign { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 20px; margin-top: 56px; padding-top: 18px; border-top: 1px solid ${C.ink}; }
  @media print { border: 0; padding: 0; margin: 0; }`;
const PrintOnly = styled.div`@media print { .hide { display: none !important; } }`;

const DialogBody = styled.div`padding: 22px 24px 28px; h4 { font-size: 16px; font-weight: 800; margin: 24px 0 6px; } h4:first-child { margin-top: 0; } ul { padding-left: 18px; } li, p { font-size: 15px; line-height: 1.55; } li + li { margin-top: 6px; }`;
const Compose = styled.div`display: grid; grid-template-columns: 230px minmax(0, 1fr); .p { border-right: 1px solid ${C.line}; } .p button { display: block; width: 100%; min-height: 56px; text-align: left; padding: 10px 16px; background: none; border: 0; border-bottom: 1px solid ${C.line}; cursor: pointer; font: 700 15px ${FONT}; color: ${C.ink}; } .p button small { display: block; font-size: 13px; font-weight: 500; color: ${C.grey}; } .p button:hover { background: ${C.cream2}; } .p button[aria-pressed="true"] { background: ${C.ink}; color: ${C.cream}; } .p button[aria-pressed="true"] small { color: ${C.greyInk}; }
  .m { padding: 16px 20px; display: flex; flex-direction: column; } label { font-size: 14px; font-weight: 700; margin-bottom: 8px; } textarea { flex: 1; min-height: 340px; width: 100%; resize: vertical; padding: 14px; font: 500 15px/1.55 ${FONT}; color: ${C.ink}; background: #fff; border: 1px solid ${C.grey}; border-radius: 0; } .f { font-size: 14px; color: ${C.grey}; margin-top: 10px; }
  @media (max-width: 700px) { grid-template-columns: 1fr; .p { border-right: 0; display: flex; overflow-x: auto; } .p button { width: auto; flex: 0 0 auto; border-right: 1px solid ${C.line}; } .p button small { display: none; } textarea { min-height: 260px; } }`;

const DAYS = [['Day 0 to 1', 'Field deployment and surveillance start'], ['Day 2 to 4', 'Infrastructure repair and sanitation response'], ['Day 5 to 7', 'Monitoring and reassessment']];

const HealthPriorityBrief = () => {
    const [wardsGeo, setWardsGeo] = useState(null);
    const [selectedWard, setSelectedWard] = useState(null);
    const [clinicalData, setClinicalData] = useState(null);
    const [priorityInfo, setPriorityInfo] = useState(null);

    const [interventions, setInterventions] = useState([]);
    const [viewMode, setViewMode] = useState('landing');
    const [detailsModalItem, setDetailsModalItem] = useState(null);
    const [isGenerating, setIsGenerating] = useState(false);
    const [isSending, setIsSending] = useState(false);
    const [advisoryModal, setAdvisoryModal] = useState(false);
    const [advisoryMessage, setAdvisoryMessage] = useState('');
    const [selectedPreset, setSelectedPreset] = useState(0);

    // Force re-render on global data update (SST Sync)
    useEffect(() => {
        const handleDataUpdate = () => {
            if (selectedWard) handleWardSelect(selectedWard);
        };
        window.addEventListener('urbanome-data-update', handleDataUpdate);
        return () => window.removeEventListener('urbanome-data-update', handleDataUpdate);
    }, [selectedWard]);

    const handleGenerate = () => {
        if (!selectedWard) return;
        setIsGenerating(true);
        setTimeout(() => {
            setIsGenerating(false);
            setViewMode('preview');
        }, 1100);
    };

    useEffect(() => {
        async function load() {
            try {
                const geo = await BoundaryService.loadWardData();
                setWardsGeo(geo);
            } catch (e) { console.error(e); }
        }
        load();
    }, []);

    // --- STRICT DATA VALIDATION ---
    const validateDataIntegrity = (signal, sourceData) => {
        if (!sourceData) return false;

        // Match Primary Disease Count
        // Note: signal.primary might be "Dengue" but sourceData has lowercase keys.
        // We map standard keys to check.
        const keyMap = {
            'Dengue': 'dengue', 'Malaria': 'malaria', 'Chikungunya': 'chikungunya',
            'Acute Diarrheal Disease': 'add', 'Cholera': 'cholera', 'Typhoid': 'typhoid',
            'Acute Respiratory Infection': 'ari', 'Influenza-Like Illness': 'ili',
            'Heat Stress': 'heat'
        };

        const dbKey = keyMap[signal.primary.name];
        const sourceCount = sourceData[dbKey] || 0;

        if (signal.primary.activeCases !== sourceCount && signal.primary.name !== 'No Active Signal') {
            console.error(`DATA INTEGRITY FAIL: Policy Brief (${signal.primary.activeCases}) != Digital Twin (${sourceCount}) for ${signal.primary.name}`);
            return false;
        }
        return true;
    };


    const handleWardSelect = async (feature) => {
        setSelectedWard(feature);
        setViewMode('analysis');

        const rawName = feature.properties.Name;
        const sectorId = getSectorID(rawName);

        try {
            // STEP 3 — SINGLE SOURCE OF TRUTH (EXACT)
            const aggregates = DiseaseDataManager.getWardAggregates();
            const wardData = aggregates[sectorId] || { dengue: 0, total: 0 };

            // STEP 4 — DISEASE DISPLAY RULES (ABSOLUTE)
            const signal = formatDiseaseSignalFromData(sectorId, wardData);
            const primary = signal.primary;

            // STEP 5 — HARD VALIDATION GUARD
            if (!validateDataIntegrity(signal, wardData)) {
                toast.error("These case counts do not match the ward map. Refresh the page.");
                return;
            }

            // STEP 7 — FAIL-SAFE GUARD
            if (!primary || typeof primary.activeCases === 'undefined') {
                console.error("DATA_MISMATCH_DETECTED: Policy Brief is not receiving expected structure from Digital Twin.");
                toast.error("Could not load this ward's data. Refresh the page.");
                return;
            }

            // Use SECTOR_HEALTH_PROFILES (same as DigitalTwin)
            const profile = SECTOR_HEALTH_PROFILES[sectorId];
            const hriScore = profile?.hri ?? 40;
            const hriData = { score: hriScore, contributors: profile?.contributors || {} };
            const ranked = rankInterventions(hriData.contributors, signal);

            // STRICT ACTION FILTERING: Primary Disease Type Only
            const topActions = ranked.filter(action => {
                // Manual Map of ID -> Disease Type Relevance
                // Vector: 'fogging-campaign', 'disease-surveillance'
                // Water: 'sanitation-response', 'drain-desilting'
                // Respiratory: 'mobile-health-camp'

                if (primary.type === 'Vector-Borne') {
                    return ['fogging-campaign', 'disease-surveillance', 'source-reduction'].includes(action.id);
                }
                if (primary.type === 'Water-Borne') {
                    return ['sanitation-response', 'drain-desilting', 'chlorine-distribution'].includes(action.id);
                }
                if (primary.type === 'Respiratory') {
                    return ['mobile-health-camp', 'mask-distribution'].includes(action.id);
                }
                if (primary.type === 'Heat-Related') {
                    return ['cool-roofing', 'hydration-points'].includes(action.id);
                }
                return false;
            }).slice(0, 4);

            setClinicalData({
                ...primary, // Flatten primary for easy access
                type: primary.type,
                name: primary.name,
                activeCases: primary.activeCases,
                trend: primary.trend,
                cluster: primary.cluster,
                transmission: primary.transmission,
                secondary: signal.secondary,
                score: hriData.score, // Already 0-100 scale
                contributors: hriData.contributors
            });

            setInterventions(topActions);

            // Determine Priority Level (Visual only, data uses strict fields)
            let level = 'Routine monitoring';
            let band = 'LOW';
            let reason = 'No active cases and a low risk score.';

            if (primary.activeCases > 0) {
                if (primary.trend === 'Rising' || primary.trend === 'Surge') {
                    level = 'Urgent response';
                    band = 'CRITICAL';
                    reason = `${primary.activeCases} active ${primary.name} cases, and the count is rising. Act now.`;
                } else {
                    level = 'High priority';
                    band = 'HIGH';
                    reason = `${primary.activeCases} active ${primary.name} cases, currently stable. Contain them before they spread.`;
                }
            } else if (hriData.score >= 80) {
                level = 'Severe risk';
                band = 'CRITICAL';
                reason = `No active cases, but the health risk index is severe at ${hriData.score.toFixed(0)}.`;
            } else if (hriData.score >= 65) {
                level = 'High risk';
                band = 'HIGH';
                reason = `No active cases, but the health risk index is high at ${hriData.score.toFixed(0)}.`;
            } else if (hriData.score >= 45) {
                level = 'Moderate risk';
                band = 'MODERATE';
                reason = `No active cases. The health risk index is moderate at ${hriData.score.toFixed(0)}, so keep watching.`;
            }

            setPriorityInfo({ level, band, reason });

        } catch (e) {
            console.error(e);
            toast.error("Could not load this ward's data. Refresh the page.");
        }
    };

    const getPresets = () => {
        const ward = selectedWard.properties.Name;
        const urgency = priorityInfo.level;
        const autoActions = interventions.slice(0, 3).map(a => `• ${a.name}`).join('\n');
        return [
            {
                label: 'From ward data', sublabel: 'Uses the scores on this page',
                message: `*Public Health Advisory*\n*${ward}*, Solapur\nRisk Level: *${urgency}*\n\n*What's happening:*\n${priorityInfo.reason}\n\n*What you should do:*\n${autoActions || '• Follow standard health precautions'}\n\n*If symptoms appear:*\nFever, fatigue, or sudden illness → contact your nearest health centre immediately\n\nStatus: Monitoring Active\nSource: CUE demo. Illustrative data, not an official alert`
            },
            {
                label: 'Dengue', sublabel: 'Mosquito breeding',
                message: `*Dengue Risk Alert*\n*${ward}*, Solapur\nHigh Risk\n\n*What's happening:*\nIncreased mosquito breeding and dengue cases detected nearby.\n\n*What you should do:*\n• Remove stagnant water around home\n• Use mosquito repellent / nets\n• Avoid outdoor exposure during evening\n\n*If symptoms appear:*\nFever, joint pain → seek medical care immediately\n\nStatus: Control measures ongoing\nSource: CUE demo. Illustrative data, not an official alert`
            },
            {
                label: 'Water contamination', sublabel: 'Drains and pipelines',
                message: `*Water Contamination Alert*\n*${ward}*, Solapur\nHigh Risk\n\n*What's happening:*\nContaminated water detected in your area due to pipeline/drain issues.\n\n*What you should do:*\n• Use only safe/filtered water\n• Avoid tap water for drinking\n• Follow strict hygiene practices\n\n*If symptoms appear:*\nFever, vomiting, diarrhoea → contact nearest health center immediately\n\nStatus: Mitigation in progress\nSource: CUE demo. Illustrative data, not an official alert`
            },
            {
                label: 'Air quality', sublabel: 'High PM2.5',
                message: `*Air Quality Alert (PM2.5 High)*\n*${ward}*, Solapur\nModerate Risk\n\n*What's happening:*\nElevated air pollution levels detected in your area.\n\n*What you should do:*\n• Wear mask outdoors\n• Avoid heavy outdoor activity\n• Keep windows closed during peak hours\n\n*If symptoms appear:*\nBreathlessness, coughing → consult doctor\n\nStatus: Monitoring active\nSource: CUE demo. Illustrative data, not an official alert`
            },
            {
                label: 'Heat stress', sublabel: 'High temperatures',
                message: `*Heat Stress Advisory*\n*${ward}*, Solapur\nHigh Risk\n\n*What's happening:*\nExtreme heat conditions detected. Risk of heat exhaustion is high.\n\n*What you should do:*\n• Stay indoors during 12pm–4pm\n• Drink water every 30 minutes\n• Wear light, loose-fitting clothing\n\n*If symptoms appear:*\nDizziness, excessive sweating, weakness → seek immediate medical help\n\nStatus: Heat watch active\nSource: CUE demo. Illustrative data, not an official alert`
            },
            {
                label: 'Write your own', sublabel: 'Blank template',
                message: `*Advisory*\n*${ward}*, Solapur\n\n\n*What's happening:*\n\n\n*What you should do:*\n• \n• \n• \n\n*If symptoms appear:*\n\n\nStatus: \nSource: CUE demo. Illustrative data, not an official alert`
            },
        ];
    };

    const openAdvisoryModal = () => {
        if (!clinicalData || !priorityInfo) return;
        const presets = getPresets();
        setSelectedPreset(0);
        setAdvisoryMessage(presets[0].message);
        setAdvisoryModal(true);
    };

    const handleSendAdvisory = async () => {
        if (!advisoryMessage.trim()) return;
        setIsSending(true);
        try {
            const res = await fetch('http://localhost:3001/api/send-advisory', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: advisoryMessage })
            });
            const data = await res.json();
            if (data.success) {
                setAdvisoryModal(false);
                toast.success('Advisory sent to Telegram');
            } else {
                toast.error(data.error || 'The advisory was not sent');
            }
        } catch {
            toast.error('Not sent. The Telegram bot is not running on port 3001.');
        } finally {
            setIsSending(false);
        }
    };

    const [field, setField] = useState(null);
    useEffect(() => { loadGeo().then(setField).catch(() => {}); }, []);
    const id = selectedWard ? getSectorID(selectedWard.properties.Name) : null;
    const pick = (sid) => { const f = wardsGeo && wardsGeo.features.find((x) => getSectorID(x.properties.Name) === sid); if (f) handleWardSelect(f); };
    const presets = useMemo(() => (advisoryModal ? getPresets() : []), [advisoryModal]);
    const d = clinicalData; const ready = selectedWard && d && priorityInfo; const place = id && wardById[id] ? wardById[id].label : '';
    const plan = detailsModalItem;

    return (
        <PrintOnly>
            <PageHead className="hide no-print">
                <h1 style={{ maxWidth: 'none' }}>One ward, one page</h1>
                <p>Pick a ward, check the risk, then print a brief for sign-off or send an advisory.</p>
                <div className="tags"><IllustrativeTag>Illustrative cases and scores</IllustrativeTag></div>
            </PageHead>
            <Grid className={viewMode === 'preview' ? 'preview' : ''}>
                <Side className="hide no-print">
                    <div className="map"><StaticField geo={field} values={SCORES} selected={id} onSelect={pick} pad={24} label="Map of 16 wards. Use the ward menu below to choose with the keyboard." /></div>
                    <div className="bar">
                        <Select aria-label="Choose a ward" value={id || ''} onChange={(e) => pick(e.target.value)}>
                            <option value="" disabled>Choose a ward</option>
                            {[...WARDS].sort((a, b) => a.id.localeCompare(b.id)).map((w) => <option key={w.id} value={w.id}>{w.no}{w.label && `, ${w.label}`}</option>)}
                        </Select>
                        <Link to="/digital-twin" state={{ brief: true, t: Date.now() }} style={{ color: C.cream, fontSize: 14, fontWeight: 700, padding: '12px 0', whiteSpace: 'nowrap' }}>Morning brief</Link>
                    </div>
                </Side>

                <Body aria-live="polite">
                    {!selectedWard && (
                        <>
                            <h2>Start with the highest scores</h2>
                            <Pick>{WARDS.slice(0, 5).map((w) => <button key={w.id} type="button" disabled={!wardsGeo} onClick={() => pick(w.id)}><i>{w.hri}</i>{w.no}{w.label && `, ${w.label}`}</button>)}</Pick>
                        </>
                    )}

                    {isGenerating && <div role="status" aria-label="Writing the brief"><Skeleton $h={54} $w="60%" /><div style={{ height: 24 }} />{[96, 88, 92, 60].map((w, i) => <div key={i} style={{ marginBottom: 12 }}><Skeleton $h={18} $w={`${w}%`} /></div>)}<div style={{ height: 20 }} /><Skeleton $h={220} /></div>}

                    {ready && viewMode === 'analysis' && !isGenerating && (
                        <>
                            <h2>{wardNo(id)}{place && <span style={{ color: C.grey }}> {place}</span>}</h2>
                            <Lead>
                                <span className="n"><NumberTicker value={Math.round(d.score)} duration={700} /></span>
                                <span className="m"><RiskBadge level={priorityInfo.band}>{priorityInfo.level}</RiskBadge><IllustrativeTag /></span>
                            </Lead>
                            <Why>{priorityInfo.reason}</Why>
                            <Bar>
                                <Button onClick={handleGenerate}><FiFileText aria-hidden="true" /> Write the brief</Button>
                                <Button $v="line" onClick={openAdvisoryModal}><FiSend aria-hidden="true" /> Send an advisory</Button>
                            </Bar>
                            <Facts>
                                <div><dt>{d.name}</dt><dd>{d.activeCases} cases, {String(d.trend).toLowerCase()}</dd></div>
                                <div><dt>How it spreads</dt><dd>{d.transmission || 'None'}</dd></div>
                                {(d.secondary || []).map((x) => <div key={x.name}><dt>{x.name}</dt><dd>{x.activeCases} cases, {String(x.trend).toLowerCase()}</dd></div>)}
                            </Facts>
                            <h3>What to do</h3>
                            {interventions.length ? (
                                <Acts>
                                    {interventions.map((a) => (
                                        <li className="a" key={a.id || a.name}>
                                            <div><b>{a.name}</b><p className="d">{a.responsibleDepartment}</p>{a.target && <p>Target: {a.target}</p>}<p>{a.impactRationale || a.description}</p></div>
                                            <Button $v="line" onClick={() => setDetailsModalItem(a)} aria-label={`Steps for ${a.name}`}>See the steps <FiArrowRight aria-hidden="true" /></Button>
                                        </li>
                                    ))}
                                </Acts>
                            ) : <p style={{ marginTop: 12, fontSize: 16 }}>Nothing beyond routine monitoring.</p>}
                        </>
                    )}

                    {ready && viewMode === 'preview' && (
                        <>
                            <Bar className="hide no-print" style={{ marginTop: 0 }}>
                                <Button onClick={() => window.print()}><FiDownload aria-hidden="true" /> Save as PDF</Button>
                                <Button $v="line" onClick={() => setViewMode('analysis')}><FiArrowLeft aria-hidden="true" /> Back to the ward</Button>
                            </Bar>
                            <Paper className="print-content">
                                <div className="top">
                                    <div><Logo height={20} /><h2>Public health brief</h2><div>{wardNo(id)}{place && `, ${place}`}, Solapur</div></div>
                                    <div><div><b>Date</b> {new Date().toLocaleDateString('en-IN')}</div><div><b>Ref</b> SMC-{id.replace('Sector-', 'S')}-2026-001</div><div style={{ marginTop: 8 }}><IllustrativeTag>Illustrative, not an official document</IllustrativeTag></div></div>
                                </div>
                                <h3>1. Assessment</h3>
                                <p>{wardNo(id)} is marked <b>{priorityInfo.level.toLowerCase()}</b>. The main concern is <b>{d.name}</b> ({d.type}), with <b>{d.activeCases} active cases</b> and trend <b>{String(d.trend).toLowerCase()}</b>.</p>
                                <p>{priorityInfo.reason}</p>
                                <h3>2. Risk factors</h3>
                                <ul><li><b>How it spreads:</b> {d.transmission}.</li><li><b>Health risk index:</b> {d.score.toFixed(1)} out of 100.</li></ul>
                                <h3>3. Proposed actions</h3>
                                <div className="plan">
                                    <b>Timeline</b>
                                    {interventions.length > 0 && interventions[0].specificTimeline ? <div>{interventions[0].specificTimeline}</div> : <ul>{DAYS.map(([a, t]) => <li key={a}><b>{a}:</b> {t}</li>)}</ul>}
                                </div>
                                <div className="scroll" tabIndex={0} role="region" aria-label="Proposed actions"><table><thead><tr><th>Action</th><th>Department</th><th>Target</th></tr></thead><tbody>{interventions.map((a) => <tr key={a.id || a.name}><td><b>{a.name}</b></td><td>{a.responsibleDepartment}</td><td>{a.target}</td></tr>)}</tbody></table></div>
                                <div className="sign"><div>Prepared with CUE</div><div>Approved by ______________________<br />Municipal Health Officer</div></div>
                            </Paper>
                        </>
                    )}
                </Body>
            </Grid>

            <Dialog open={!!plan} onClose={() => setDetailsModalItem(null)} title={plan ? plan.name : ''} width={640}>
                {plan && (
                    <DialogBody>
                        <h4>Steps</h4><ul>{(plan.executionSteps || []).map((x) => <li key={x}>{x.replace(/^Step \d+:\s*/, '')}</li>)}</ul>
                        <h4>When</h4><p>{plan.specificTimeline || 'Start on day 0'}</p>
                        <h4>What it needs</h4><p>{plan.resourceRequirements?.manpower || 'Standard crew'}. {plan.resourceRequirements?.vehicles || 'Standard fleet'}. {plan.resourceRequirements?.equipment || 'Standard kit'}.</p>
                        <h4>Expected effect</h4><p>{plan.expectedHealthImpact}</p><p style={{ marginTop: 6 }}><b>Measure:</b> {plan.successMetric || 'Fewer active cases'}</p>
                        <div style={{ marginTop: 18 }}><IllustrativeTag>Illustrative estimate</IllustrativeTag></div>
                    </DialogBody>
                )}
            </Dialog>

            <Dialog open={advisoryModal && !!ready} onClose={() => setAdvisoryModal(false)} title={id ? `Advisory for ${wardNo(id)}` : 'Advisory'} width={860}>
                {ready && (
                    <Compose>
                        <div className="p">{presets.map((p, i) => <button key={p.label} type="button" aria-pressed={selectedPreset === i} onClick={() => { setSelectedPreset(i); setAdvisoryMessage(p.message); }}>{p.label}<small>{p.sublabel}</small></button>)}</div>
                        <div className="m">
                            <label htmlFor="adv">Message</label>
                            <textarea id="adv" value={advisoryMessage} onChange={(e) => { setAdvisoryMessage(e.target.value); setSelectedPreset(null); }} />
                            <p className="f">*bold* and _italic_ work in Telegram. This sends a real message to everyone on the bot&apos;s chat list.</p>
                            <Bar style={{ marginTop: 16 }}><Button onClick={handleSendAdvisory} disabled={isSending || !advisoryMessage.trim()}><FiSend aria-hidden="true" /> {isSending ? 'Sending' : 'Send to Telegram'}</Button><Button $v="line" onClick={() => setAdvisoryModal(false)}>Cancel</Button></Bar>
                        </div>
                    </Compose>
                )}
            </Dialog>
        </PrintOnly>
    );
};

export default HealthPriorityBrief;
