import React, { useState, useEffect, useMemo } from 'react';
import styled from 'styled-components';
import toast from 'react-hot-toast';
import BoundaryService from '../services/boundaryService';
import { getSectorID } from '../utils/HospitalRegistry';
import { DiseaseDataManager } from '../utils/DiseaseDataManager';
import { formatDiseaseSignalFromData } from '../services/diseaseService';
import { rankInterventions } from '../utils/interventionLogic';
import { SECTOR_HEALTH_PROFILES } from '../services/plannerState';
import { FiPrinter } from 'react-icons/fi';
import { RISK } from '../cue/tokens';
import { T, paperVars } from '../cue/theme';
import { LAYER_ICON, actionIcon, diseaseIcon } from '../cue/glass/icons';
import WardShape from '../cue/WardShape';
import Logo from '../cue/Logo';
import { PageHead, Panel, Section, TableWrap } from '../cue/Page';
import Metric, { MetricGrid } from '../cue/Metric';
import { deptName } from '../cue/recommend';
import { Button, Dialog, IllustrativeTag, RiskBadge, Skeleton } from '../cue/ui';
import StaticField from '../cue/map/StaticField';
import { WARDS, hriValues, loadGeo, wardById, wardName, wardNo } from '../cue/map/wardModel';

const SCORES = hriValues();

const Grid = styled.div`display: grid; grid-template-columns: minmax(290px, 360px) minmax(0, 1fr); gap: 14px; align-items: start; padding: 10px 28px 40px; @media (max-width: 1024px) { grid-template-columns: minmax(0, 1fr); } @media (max-width: 640px) { padding: 8px 16px 32px; } @media print { display: block; padding: 0; }`;
const Side = styled(Panel)`padding: 18px; position: sticky; top: 14px; label { font-size: 13px; font-weight: 600; display: block; margin-bottom: 6px; } .map { height: 340px; margin-top: 14px; } @media (max-width: 1024px) { position: static; .map { height: 280px; } }`;
const Select = styled.select`&& { width: 100%; min-height: 44px; padding: 0 14px; font-size: 15px; border-radius: 13px; border-color: var(--t-field); }`;
const Body = styled(Section)`&& { padding: 6px 0 0 8px; } h2 { font-size: 26px; font-weight: 700; letter-spacing: -.022em; line-height: 1.2; margin: 0; } h3 { font-size: 19px; font-weight: 650; letter-spacing: -.015em; margin: 30px 0 12px; } min-width: 0; @media (max-width: 1024px) { && { padding: 6px 0 0; } }`;
const Why = styled.p`font-size: 16px; line-height: 1.5; max-width: 70ch; margin: 8px 0 18px; color: ${T.grey};`;
const Bar = styled.div`display: flex; flex-wrap: wrap; gap: 10px; margin-top: 18px;`;
/* Paper is always light, on screen and in print. */
const Paper = styled.article`${paperVars} background: #fff; color: #1D1D1F; border-radius: 6px; box-shadow: 0 0 0 .5px rgba(0,0,0,.14), 0 2px 5px rgba(20,25,40,.08), 0 30px 70px rgba(20,25,40,.2); padding: clamp(20px, 4vw, 52px); margin: 22px auto 0; font-size: 14px; line-height: 1.6; max-width: 860px; animation: paper 640ms cubic-bezier(.2,.9,.25,1) backwards; @keyframes paper { from { opacity: 0; transform: translateY(60px) scale(.96); } }
  .top { display: flex; flex-wrap: wrap; gap: 16px; justify-content: space-between; align-items: flex-end; padding-bottom: 14px; border-bottom: 2px solid #1D1D1F; } && h2 { font-size: 22px; margin-top: 12px; } && h3 { font-size: 15px; letter-spacing: 0; margin: 22px 0 6px; } ul { padding-left: 18px; } p + p { margin-top: 6px; } b { font-weight: 600; }
  .scroll { overflow-x: auto; } table { width: 100%; border-collapse: collapse; margin-top: 12px; } th, td { text-align: left; vertical-align: top; padding: 8px 12px 8px 0; border-bottom: 1px solid #D3D6DC; } th { font-weight: 600; } .sign { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 20px; margin-top: 44px; padding-top: 14px; border-top: 1px solid #1D1D1F; }
  @media print { box-shadow: none; border-radius: 0; padding: 0; margin: 0; max-width: none; animation: none; }`;
const PrintOnly = styled.div`@media print { .hide { display: none !important; } }`;
const Acts = styled.ul`list-style: none; display: grid; gap: 10px; li { display: grid; grid-template-columns: 46px minmax(0, 1fr) auto; gap: 4px 16px; align-items: center; padding: 16px 18px; border-radius: 18px; background: ${T.surface}; box-shadow: var(--t-lift); font-size: 14px; line-height: 1.45; } .i { width: 46px; height: 46px; border-radius: 14px; display: grid; place-items: center; background: ${T.actionSoft}; color: ${T.action}; } b { font-size: 16px; font-weight: 600; } .m { color: ${T.grey}; font-size: 13px; margin-top: 3px; } @media (max-width: 640px) { li { grid-template-columns: 46px minmax(0, 1fr); } li > button { grid-column: 1 / -1; margin-top: 8px; } }`;

const DialogBody = styled.div`padding: 22px 24px 28px; h4 { font-size: 16px; font-weight: 600; margin: 24px 0 6px; } h4:first-child { margin-top: 0; } ul { padding-left: 18px; } li, p { font-size: 15px; line-height: 1.55; } li + li { margin-top: 6px; }`;
const Compose = styled.div`display: grid; grid-template-columns: 240px minmax(0, 1fr); .p { border-right: 1px solid ${T.line}; padding: 10px; display: grid; gap: 3px; align-content: start; } .p button { display: block; width: 100%; min-height: 54px; text-align: left; padding: 9px 13px; background: none; border: 0; border-radius: 12px; cursor: pointer; font: 600 15px ${T.font}; color: ${T.ink}; transition: background 140ms; } .p button small { display: block; font-size: 13px; font-weight: 400; color: ${T.grey}; } .p button:hover { background: ${T.fill}; } .p button[aria-pressed="true"] { background: ${T.btn}; color: #fff; } .p button[aria-pressed="true"] small { color: #fff; }
  .m { padding: 18px 20px 20px; display: flex; flex-direction: column; } label { font-size: 14px; font-weight: 600; margin-bottom: 8px; } && textarea { flex: 1; min-height: 340px; width: 100%; resize: vertical; padding: 14px; font: 400 15px/1.55 ${T.font}; color: ${T.ink}; border: 1px solid var(--t-field); border-radius: 14px; } .f { font-size: 14px; color: ${T.grey}; margin-top: 10px; }
  @media (max-width: 700px) { grid-template-columns: minmax(0, 1fr); .p { border-right: 0; border-bottom: 1px solid ${T.line}; display: flex; overflow-x: auto; } .p button { width: auto; min-height: 44px; flex: 0 0 auto; } .p button small { display: none; } && textarea { min-height: 260px; } }`;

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
                    reason = `${primary.activeCases} active ${primary.name} cases, and the count is rising. A response is needed.`;
                } else {
                    level = 'High priority';
                    band = 'HIGH';
                    reason = `${primary.activeCases} active ${primary.name} cases. Trend: ${String(primary.trend).toLowerCase()}. Containment is recommended.`;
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
                reason = `No active cases. The health risk index is moderate at ${hriData.score.toFixed(0)}, so continue monitoring.`;
            }

            setPriorityInfo({ level, band, reason });

        } catch (e) {
            console.error(e);
            toast.error("Could not load this ward's data. Refresh the page.");
        }
    };

    const getPresets = () => {
        const ward = wardNo(getSectorID(selectedWard.properties.Name));
        const urgency = priorityInfo.level;
        const autoActions = interventions.slice(0, 3).map(a => `• ${a.name}`).join('\n');
        return [
            {
                label: 'From ward data', sublabel: 'Uses the scores on this page',
                message: `*Public Health Advisory*\n*${ward}*, Solapur\nRisk Level: *${urgency}*\n\n*What's happening:*\n${priorityInfo.reason}\n\n*Planned municipal measures:*\n${autoActions || '• Routine monitoring'}\n\n*If symptoms appear:*\nFever, fatigue, or sudden illness → contact your nearest health centre immediately\n\nStatus: Monitoring\nSource: CUE demo. Illustrative data, not an official alert`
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
            <PageHead className="hide no-print"><h1>Ward briefs</h1><p>Review one ward&apos;s health position, prepare a printable brief for approval, or issue a public advisory.</p></PageHead>
            <Grid>
                <Side className="hide no-print">
                    <label htmlFor="br-ward">Ward</label>
                    <Select id="br-ward" value={id || ''} disabled={!wardsGeo} onChange={(e) => pick(e.target.value)}><option value="" disabled>Select a ward</option>{WARDS.map((w) => <option key={w.id} value={w.id}>{wardName(w.id)} (HRI {w.hri})</option>)}</Select>
                    <div className="map"><StaticField geo={field} values={SCORES} selected={id} onSelect={pick} pad={12} label="Map of 16 wards with Health Risk Index. Use the ward menu above to choose with the keyboard." /></div>
                    <p style={{ fontSize: 13, color: T.grey, marginTop: 8 }}>Ward number, with Health Risk Index below it.</p>
                </Side>

                <Body aria-live="polite">
                    {!selectedWard && (
                        <>
                            <h2>Select a ward to begin</h2><Why>The five wards with the highest Health Risk Index are listed here.</Why>
                            <TableWrap tabIndex={0} role="region" aria-label="Table by ward"><table><thead><tr><th scope="col">Ward</th><th scope="col" className="num">HRI</th><th scope="col">Risk level</th><th scope="col">Brief</th></tr></thead><tbody>{WARDS.slice(0, 5).map((w) => <tr key={w.id}><th scope="row">{wardName(w.id)}</th><td className="num">{w.hri}</td><td><RiskBadge level={w.level} /></td><td><Button $v="line" style={{ whiteSpace: 'nowrap', paddingLeft: 12, paddingRight: 12 }} disabled={!wardsGeo} onClick={() => pick(w.id)}>Review {w.no}</Button></td></tr>)}</tbody></table></TableWrap>
                        </>
                    )}

                    {isGenerating && <div role="status" aria-label="Preparing the brief">{[60, 96, 88, 92].map((w, i) => <div key={i} style={{ marginBottom: 12 }}><Skeleton $h={16} $w={`${w}%`} /></div>)}<Skeleton $h={200} /></div>}

                    {ready && viewMode === 'analysis' && !isGenerating && (
                        <>
                            <div style={{ display: 'flex', gap: 20, alignItems: 'center', marginBottom: 4 }}><WardShape id={id} color={RISK[wardById[id].level].color} size={132} /><div style={{ minWidth: 0 }}><h2 style={{ marginBottom: 8 }}>{wardName(id)}</h2><RiskBadge level={priorityInfo.band}>{priorityInfo.level}</RiskBadge><Why>{priorityInfo.reason}</Why></div></div>
                            <MetricGrid $min="200px"><Metric k="hri" Icon={LAYER_ICON.hri} value={Math.round(d.score)} note={`${RISK[wardById[id].level].word} risk`} /><Metric k="cases" Icon={diseaseIcon(d.name)} name={`Reported ${d.name.toLowerCase()} cases`} value={d.activeCases} note={`Trend: ${String(d.trend).toLowerCase()}`} />{(d.secondary || []).map((x) => <Metric key={x.name} k="cases" Icon={diseaseIcon(x.name)} name={`Reported ${x.name.toLowerCase()} cases`} value={x.activeCases} note={`Trend: ${String(x.trend).toLowerCase()}`} />)}</MetricGrid>
                            <p style={{ fontSize: 14, marginTop: 10 }}>Transmission route: {d.transmission || 'not applicable'}.</p>
                            <Bar><Button onClick={handleGenerate}>Prepare {wardNo(id)} brief</Button><Button $v="line" onClick={openAdvisoryModal}>Draft public advisory</Button></Bar>
                            <h3>Proposed interventions</h3>
                            {interventions.length ? <Acts aria-label="Proposed interventions">{interventions.map((a) => { const I = actionIcon(a.name); return <li key={a.id || a.name}><span className="i"><I size={24} aria-hidden="true" /></span><div><b>{a.name}</b><div>{a.impactRationale || a.description}</div><div className="m">Lead: {deptName(a.responsibleDepartment)}. {a.resourceRequirements?.manpower ? `Staff required: ${a.resourceRequirements.manpower}` : <span data-fine>Staff required: not yet specified</span>}</div></div><Button $v="line" onClick={() => setDetailsModalItem(a)} aria-label={`View procedure for ${a.name}`}>View procedure</Button></li>; })}</Acts> : <p style={{ fontSize: 15 }}>No intervention beyond routine monitoring.</p>}
                            {interventions.length > 0 && <p data-fine style={{ fontSize: 13, color: T.grey, marginTop: 8 }}>Resources are planning assumptions, to be confirmed by each department.</p>}
                        </>
                    )}

                    {ready && viewMode === 'preview' && (
                        <>
                            <Bar className="hide no-print" style={{ marginTop: 0 }}><Button onClick={() => window.print()}><FiPrinter size={16} aria-hidden="true" />Print or save as PDF</Button><Button $v="line" onClick={() => setViewMode('analysis')}>Back to {wardNo(id)} review</Button></Bar>
                            <Paper className="print-content">
                                <div className="top"><div><Logo height={16} color="#1D1D1F" /><h2>Ward public health brief</h2><div>{wardName(id)}, Solapur</div></div><div><div><b>Date</b> {new Date().toLocaleDateString('en-IN')}</div><div data-fine><b>Reference</b> CUE-DEMO-{id.slice(-2)}</div><div style={{ marginTop: 6 }}><IllustrativeTag>Illustrative. Not an official document</IllustrativeTag></div></div></div>
                                <h3>1. Assessment</h3>
                                <p>Response level: <b>{priorityInfo.level}</b>. The leading concern is {d.name.toLowerCase()} ({String(d.type).toLowerCase()}), with {d.activeCases} active cases. Trend: {String(d.trend).toLowerCase()}.</p>
                                <h3>2. Basis for the assessment</h3>
                                <ul><li>Health Risk Index: {Math.round(d.score)} out of 100 ({RISK[wardById[id].level].word.toLowerCase()}). Wards at 65 or above need a response.</li><li>Transmission route: {d.transmission || 'not applicable'}.</li></ul>
                                <h3>3. Proposed interventions</h3>
                                <div className="scroll" tabIndex={0} role="region" aria-label="Proposed interventions"><table><thead><tr><th>Intervention</th><th>Lead department</th><th>Resources<span data-fine> (planning assumption)</span></th><th>Success measure</th></tr></thead><tbody>{interventions.map((a) => <tr key={a.id || a.name}><td><b>{a.name}</b><br />{a.target}</td><td>{deptName(a.responsibleDepartment)}</td><td>{a.resourceRequirements ? [a.resourceRequirements.manpower, a.resourceRequirements.vehicles, a.resourceRequirements.equipment].filter((x) => x && x !== 'None').join('. ') : 'Not yet specified'}</td><td>{a.successMetric || 'Not yet specified'}</td></tr>)}</tbody></table></div>
                                {!interventions.length && <p>No intervention beyond routine monitoring.</p>}
                                <h3>4. Schedule</h3>
                                <ul>{interventions.length > 0 && interventions[0].specificTimeline ? interventions[0].specificTimeline.split(' | ').map((x) => <li key={x}>{x}</li>) : DAYS.map(([a, t]) => <li key={a}>{a}: {t}</li>)}</ul>
                                <h3>5. Decision requested</h3><p>Approval to begin the interventions in section 3, subject to a cost estimate. Costs are not included in this brief.</p>
                                <div className="sign"><div>Prepared with CUE</div><div>Approved by ______________________<br />Municipal Health Officer</div></div>
                            </Paper>
                        </>
                    )}
                </Body>
            </Grid>

            <Dialog open={!!plan} onClose={() => setDetailsModalItem(null)} title={plan ? plan.name : ''} width={640}>
                {plan && (
                    <DialogBody>
                        <h4>Procedure</h4><ul>{(plan.executionSteps || []).map((x) => <li key={x}>{x.replace(/^Step \d+:\s*/, '')}</li>)}</ul>
                        <h4>Schedule</h4><p>{plan.specificTimeline || 'Start on day 0'}</p>
                        <h4>Resources<span data-fine> (planning assumption)</span></h4><p>{plan.resourceRequirements?.manpower || 'Staff not yet specified'}. {plan.resourceRequirements?.vehicles || 'Vehicles not yet specified'}. {plan.resourceRequirements?.equipment || 'Equipment not yet specified'}.</p>
                        <h4>Expected outcome</h4><p>{plan.expectedHealthImpact}</p><p style={{ marginTop: 6 }}>Success measure: {plan.successMetric || 'Fewer active cases'}</p>
                        
                    </DialogBody>
                )}
            </Dialog>

            <Dialog open={advisoryModal && !!ready} onClose={() => setAdvisoryModal(false)} title={id ? `Public advisory for ${wardNo(id)}` : 'Public advisory'} width={860}>
                {ready && (
                    <Compose>
                        <div className="p">{presets.map((p, i) => <button key={p.label} type="button" aria-pressed={selectedPreset === i} onClick={() => { setSelectedPreset(i); setAdvisoryMessage(p.message); }}>{p.label}<small>{p.sublabel}</small></button>)}</div>
                        <div className="m">
                            <label htmlFor="adv">Message</label>
                            <textarea id="adv" value={advisoryMessage} onChange={(e) => { setAdvisoryMessage(e.target.value); setSelectedPreset(null); }} />
                            <p className="f">*bold* and _italic_ work in Telegram. This sends a real message to everyone on the bot&apos;s chat list.</p>
                            <Bar style={{ marginTop: 16 }}><Button onClick={handleSendAdvisory} disabled={isSending || !advisoryMessage.trim()}>{isSending ? 'Sending' : 'Send advisory to Telegram subscribers'}</Button><Button $v="line" onClick={() => setAdvisoryModal(false)}>Cancel</Button></Bar>
                        </div>
                    </Compose>
                )}
            </Dialog>
        </PrintOnly>
    );
};

export default HealthPriorityBrief;
