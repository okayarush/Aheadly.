import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import styled from 'styled-components';
import toast from 'react-hot-toast';
import { FiArrowLeft, FiArrowRight, FiBell, FiCheck, FiFileText, FiHome, FiMic, FiUser, FiX } from 'react-icons/fi';
import { C } from '../cue/tokens';
import Logo from '../cue/Logo';
import { Choice, Choices, Field, Input, Select, Switch } from '../cue/Form';
import { Rows } from '../cue/Page';
import { Button, Dialog, IconButton, IllustrativeTag, NumberTicker, RiskBadge } from '../cue/ui';
import { wardById } from '../cue/map/wardModel';

const TRANSLATIONS = {
  en: {
    langToggle: "मराठी",
    online: "Online",
    offline: "Offline, 3 surveys waiting",
    syncNow: "Sync now",
    syncSuccess: "Demo only. Nothing was uploaded.",
    workerName: "Sunita Pawar",
    workerId: "ASHA ID: SMC-ASHA-0142, Ward 12",
    viewPassport: "View ID card",
    briefTitle: "Today in Ward 12",
    routeTitle: "Today’s visits",
    completed: "Done",
    pending: "To do",
    skipped: "Skipped",
    startSurvey: "Start the survey",
    progress: "4 of 12 done",
    escalate: "Report an emergency",
    escalationTitle: "What is the emergency?",
    critPatient: "Someone is very ill and needs care now",
    diseaseCluster: "Several people have the same illness",
    infraEmerg: "A danger in the street, such as an open drain",
    alertSent: "Demo only. No alert was sent. In a real emergency, call 108.",
    next: "Next",
    submit: "Finish the survey",
    passportHeader: "Sample ID card, not valid",
    passportAuth: "ASHA health worker",
    passportFooter: "This is a design sample. It does not give anyone permission to visit homes.",

    // Brief content
    briefHRI: "Ward score",
    briefAlertLabel: "Watch for",
    briefAlertDesc: "Signs of dengue are rising. Ask about fever and joint pain, and look for standing water, at every home.",
    briefFocusLabel: "Go here first",
    briefFocusDesc: "Mangalwar Peth and Gandhi Chowk. Three homes were high risk yesterday.",
    briefWeatherLabel: "Weather",
    briefWeatherDesc: "Humidity is 84%, which suits mosquitoes. Check standing water first.",
    briefVaccineLabel: "Vaccines",
    briefVaccineDesc: "Two homes on your route have a late polio dose.",

    // Alerts tab
    alertsHeader: "Alerts",
    alert1Title: "Dengue signs in Mangalwar Peth",
    alert1Time: "2 hours ago",
    alert1Desc: "The city health office marked 3 high-risk homes near your route.",
    alert2Title: "Vaccine drive in Ward 12",
    alert2Time: "5 hours ago",
    alert2Desc: "Polio drive on 22 March. Four homes on your list are late.",
    alert3Title: "Humid weather",
    alert3Time: "Yesterday",
    alert3Desc: "High humidity for the next 3 days. Check standing water first.",
    alert4Title: "Surveys synced",
    alert4Time: "Yesterday",
    alert4Desc: "3 surveys were uploaded.",

    // Surveys tab
    surveysMonthHeader: "March 2026",
    recentSurveys: "Recent surveys",
    todayPending: "Today",
    todayLabel: "Today",
    yesterdayLabel: "Yesterday",

    // Profile tab
    workSummary: "Your work",
    surveysMonthLabel: "Surveys this month",
    surveyStreakLabel: "Days in a row",
    streakVal: "18",
    hhCoverage: "Homes covered in Ward 12",
    escalationsRaised: "Emergencies reported",
    detailsLabel: "Details",
    supervisorLabel: "Supervisor",
    wardAssignLabel: "Ward",
    wardAssignVal: "Ward 12",
    activeSinceLabel: "Active since",
    helplineLabel: "Helpline",
    signOut: "Leave the demo",

    // Passport detail labels
    passportWardLabel: "Ward Assignment",
    passportSinceLabel: "Active Since",
    passportSupervisorLabel: "Supervisor",
    passportHelplineLabel: "Helpline",
    passportWardVal: "Ward 12",
    passportSinceVal: "March 2021",
    passportSupervisorVal: "Dr. Meena Kulkarni",
    passportHelplineVal: "1800-XXX-XXXX",

    // Bottom nav
    navHome: "Home",
    navAlerts: "Alerts",
    navSurveys: "Surveys",
    navProfile: "Profile",

    // Survey
    beforeBegin: "Before you begin",
    contextualAlert: "Tick each one to start.",
    step0_1: "Introduce yourself and show your ID card",
    step0_2: "Ask if anyone has had a fever in the last 7 days",
    step0_3: "Look for standing water and open containers outside",
    step0_4: "Note children under 5 and pregnant women",
    step0_5: "Check that the household ID matches your register",

    step1Title: "The home",
    labelSector: "Ward",
    labelHouseNo: "House number",
    labelHHId: "Household ID (cannot be changed)",
    labelLandmark: "Landmark",
    labelResidents: "People living here",
    labelResName: "Head of household",
    labelContact: "Contact number",
    sectorOpt1: "Ward 12 (Market Yard)",
    sectorOpt2: "Ward 11",

    step2Title: "Who lives here",
    labelChildUnder5: "Children under 5",
    labelChild518: "Children 5 to 18",
    labelAdults: "Adults",
    labelSeniors: "Aged 60 or over",
    pregnantWomen: "Someone is pregnant",
    memberDisability: "Someone has a disability",

    step3Title: "Symptoms in the last 7 days",
    symFever: "Fever",
    symJoint: "Joint or muscle pain",
    symHeadache: "Headache",
    symVomit: "Vomiting",
    symDiarrhea: "Diarrhoea",
    symRash: "Rash",
    labelSymDuration: "How many days?",
    hospitalisation: "Someone was in hospital in the last 30 days",

    step4Title: "Water and toilets",
    labelDrinkSrc: "Drinking water",
    labelWaterStorage: "Water storage",
    labelStagnant: "Standing water nearby",
    labelToilet: "Toilet",
    openDrain: "There is an open drain",
    optMunTap: "Municipal tap",
    optWell: "Well or borewell",
    optTanker: "Water tanker",
    optClosed: "Closed containers",
    optOpenFlagged: "Open container",
    optNo: "No",
    optYesFront: "Yes, in front of the house",
    optYesBack: "Yes, behind the house",
    optIndoor: "Indoor flush",
    optPublic: "Public or community toilet",

    step5Title: "Vaccines",
    child3yr: "Child, 3 years",
    polio: "Polio",
    overdue: "Late",
    bcg: "BCG",
    doneTick: "Done",
    measles: "Measles",
    adult34yr: "Adult, 34 years",
    covidBooster: "COVID booster",
    dueSoon: "Due soon",
    allOthers3: "The other 3 people",
    stdSchedule: "Standard vaccines",
    upToDate: "Up to date",
    advisedVaccines: "I explained which vaccines are late",

    step6Title: "Anything else?",
    voiceNoteDesc: "Say anything the form did not ask about. You can skip this.",

    aiDebrief: "Survey result",
    aiSub: "Sample result for HH-2024-0847. It does not change with your answers yet.",
    highRisk: "High risk",
    aiPoint1: "Two people have fever and joint pain, which can be dengue.",
    aiPoint2: "Water is stored open, and there is standing water outside. Mosquitoes can breed here.",
    aiPoint3: "There is an open drain.",
    aiPoint4: "A child is late for a polio vaccine.",
    clusterIntel: "Three homes on this street had a similar result this week. An illness may be spreading here.",
    flagAlert: "Tell the city",
    scheduleFollowup: "Visit again in 3 days",
    close: "Next home",
    illus: "Illustrative data", demoOnly: "Demo only. Nothing was saved.", noRecord: "Recording is not part of this demo.", record: "Record a voice note", back: "Back", leaveSurvey: "Close the survey", people: "people", flagged: "High risk last visit", goOffline: "Try offline mode", changeRole: "Change role", closed: "Survey closed. Nothing was saved."
  },
  mr: {
    langToggle: "English",
    online: "ऑनलाइन",
    offline: "ऑफलाइन, 3 सर्वेक्षणे प्रलंबित",
    syncNow: "आता सिंक करा",
    syncSuccess: "फक्त डेमो. काहीही अपलोड झाले नाही.",
    workerName: "सुनीता पवार",
    workerId: "ASHA ID: SMC-ASHA-0142, प्रभाग 12",
    viewPassport: "ओळखपत्र पहा",
    briefTitle: "आज प्रभाग 12 मध्ये",
    routeTitle: "आजच्या भेटी",
    completed: "पूर्ण झाले",
    pending: "प्रलंबित",
    skipped: "वगळले",
    startSurvey: "सर्वेक्षण सुरू करा",
    progress: "12 पैकी 4 पूर्ण",
    escalate: "तातडीची सूचना",
    escalationTitle: "आणीबाणी सूचना पाठवा",
    critPatient: "गंभीर रुग्ण, तातडीची काळजी आवश्यक",
    diseaseCluster: "अनेक लोकांना एकच आजार",
    infraEmerg: "रस्त्यावरील धोका, उदा. खुली गटार",
    alertSent: "फक्त डेमो. सूचना पाठवली नाही. खऱ्या आणीबाणीत 108 वर कॉल करा.",
    next: "पुढे",
    submit: "सर्वेक्षण पूर्ण करा",
    passportHeader: "नमुना ओळखपत्र, वैध नाही",
    passportAuth: "ASHA आरोग्य कार्यकर्ती",
    passportFooter: "हा फक्त नमुना आहे. यामुळे घरभेटीची परवानगी मिळत नाही.",

    // Brief content
    briefHRI: "प्रभागाचा स्कोअर",
    briefAlertLabel: "लक्ष ठेवा",
    briefAlertDesc: "डेंगूचे संकेत वाढत आहेत. आज प्रत्येक घरात ताप, सांधेदुखी आणि साचलेले पाणी तपासा.",
    briefFocusLabel: "आधी इथे जा",
    briefFocusDesc: "मंगळवार पेठ आणि गांधी चौक. काल 3 घरे उच्च धोक्याची होती.",
    briefWeatherLabel: "हवामान",
    briefWeatherDesc: "आज आर्द्रता 84% आहे, जी डासांसाठी अनुकूल आहे. आधी साचलेले पाणी तपासा.",
    briefVaccineLabel: "लसीकरण",
    briefVaccineDesc: "तुमच्या मार्गावरील 2 घरांचे पोलिओ डोस थकीत आहेत.",

    // Alerts tab
    alertsHeader: "सूचना आणि सतर्कता",
    alert1Title: "मंगळवार पेठेत डेंगूची लक्षणे",
    alert1Time: "2 तासांपूर्वी",
    alert1Desc: "SMC आरोग्य विभागाने तुमच्या मार्गाजवळ 3 उच्च धोक्याची घरे चिन्हांकित केली.",
    alert2Title: "लसीकरण मोहीम, प्रभाग 12",
    alert2Time: "5 तासांपूर्वी",
    alert2Desc: "22 मार्चला पोलिओ मोहीम नियोजित. तुमच्या यादीत 4 थकीत घरे.",
    alert3Title: "हवामान सल्ला",
    alert3Time: "काल",
    alert3Desc: "पुढील 3 दिवस उच्च आर्द्रतेचा अंदाज. साचलेल्या पाण्याची तपासणी प्राधान्याने करा.",
    alert4Title: "सिंक पूर्ण",
    alert4Time: "काल",
    alert4Desc: "3 सर्वेक्षणे अपलोड झाली.",

    // Surveys tab
    surveysMonthHeader: "मार्च 2026",
    recentSurveys: "अलीकडील सर्वेक्षणे",
    todayPending: "आज",
    todayLabel: "आज",
    yesterdayLabel: "काल",

    // Profile tab
    workSummary: "कामाचा सारांश",
    surveysMonthLabel: "या महिन्यातील सर्वेक्षणे",
    surveyStreakLabel: "सलग दिवस",
    streakVal: "18",
    hhCoverage: "प्रभाग 12 मधील घरे",
    escalationsRaised: "तातडीच्या सूचना पाठवल्या",
    detailsLabel: "तपशील",
    supervisorLabel: "पर्यवेक्षक",
    wardAssignLabel: "प्रभाग नियुक्ती",
    wardAssignVal: "प्रभाग 12",
    activeSinceLabel: "पासून सक्रिय",
    helplineLabel: "हेल्पलाइन",
    signOut: "डेमो सोडा",

    // Passport detail labels
    passportWardLabel: "प्रभाग नियुक्ती",
    passportSinceLabel: "पासून सक्रिय",
    passportSupervisorLabel: "पर्यवेक्षक",
    passportHelplineLabel: "हेल्पलाइन",
    passportWardVal: "प्रभाग 12",
    passportSinceVal: "मार्च 2021",
    passportSupervisorVal: "डॉ. मीना कुलकर्णी",
    passportHelplineVal: "1800-XXX-XXXX",

    // Bottom nav
    navHome: "मुखपृष्ठ",
    navAlerts: "सतर्कता",
    navSurveys: "सर्वेक्षणे",
    navProfile: "प्रोफाइल",

    // Survey Translations
    beforeBegin: "सुरू करण्यापूर्वी",
    contextualAlert: "सुरू करण्यासाठी प्रत्येकावर खूण करा.",
    step0_1: "तुमची ओळख करून द्या आणि ओळखपत्र दाखवा",
    step0_2: "गेल्या 7 दिवसात कोणाला ताप आला होता का ते विचारा",
    step0_3: "प्रवेश करण्यापूर्वी साचलेले पाणी / उघडे डबे तपासा",
    step0_4: "5 वर्षांखालील मुले किंवा गर्भवती महिला आहेत का याची नोंद घ्या",
    step0_5: "घरगुती आयडी तुमच्या रजिस्टरशी जुळतो का याची पुष्टी करा",

    step1Title: "घराचा तपशील",
    labelSector: "प्रभाग",
    labelHouseNo: "घर क्रमांक",
    labelHHId: "घर आयडी (बदलता येत नाही)",
    labelLandmark: "खूण",
    labelResidents: "रहिवाशांची संख्या",
    labelResName: "रहिवाशाचे नाव (कुटुंब प्रमुख)",
    labelContact: "संपर्क क्रमांक",
    sectorOpt1: "प्रभाग 12 (मार्केट यार्ड)",
    sectorOpt2: "प्रभाग 11",

    step2Title: "घरात कोण राहते",
    labelChildUnder5: "5 वर्षांखालील मुले",
    labelChild518: "5-18 वर्षे मुले",
    labelAdults: "प्रौढ",
    labelSeniors: "ज्येष्ठ (60+)",
    pregnantWomen: "घरात गर्भवती महिला",
    memberDisability: "कोणताही अपंग सदस्य",

    step3Title: "गेल्या 7 दिवसांतील लक्षणे",
    symFever: "ताप",
    symJoint: "सांधे/स्नायू दुखणे",
    symHeadache: "डोकेदुखी",
    symVomit: "उलटी",
    symDiarrhea: "जुलाब",
    symRash: "पुरळ",
    labelSymDuration: "लक्षणांचा कालावधी (दिवस)",
    hospitalisation: "गेल्या 30 दिवसांत कोणाला रुग्णालयात भरती केले?",

    step4Title: "पाणी आणि शौचालय",
    labelDrinkSrc: "पिण्याचे पाण्याचे स्त्रोत",
    labelWaterStorage: "पाणीसाठा",
    labelStagnant: "जवळपास साचलेले पाणी",
    labelToilet: "शौचालय सुविधा",
    openDrain: "खुली गटार दृश्यमान",
    optMunTap: "महानगरपालिका नळ",
    optWell: "विहीर / बोअरवेल",
    optTanker: "पाण्याचा टँकर",
    optClosed: "बंद डबे",
    optOpenFlagged: "उघडा डबा",
    optNo: "नाही",
    optYesFront: "होय, घरासमोर",
    optYesBack: "होय, घरामागे",
    optIndoor: "आतील फ्लश",
    optPublic: "सार्वजनिक / सामुदायिक शौचालय",

    step5Title: "लसीकरण",
    child3yr: "मूल (3 वर्षे)",
    polio: "पोलिओ",
    overdue: "थकीत",
    bcg: "BCG",
    doneTick: "झाले",
    measles: "गोवर",
    adult34yr: "प्रौढ (34 वर्षे)",
    covidBooster: "COVID बूस्टर",
    dueSoon: "लवकरच",
    allOthers3: "इतर सर्व (3 सदस्य)",
    stdSchedule: "मानक वेळापत्रक",
    upToDate: "अद्ययावत",
    advisedVaccines: "थकीत लसींबाबत सल्ला दिला",

    step6Title: "आणखी काही?",
    voiceNoteDesc: "फॉर्ममध्ये न नोंदलेली कोणतीही असामान्य गोष्ट सांगा.",

    aiDebrief: "सर्वेक्षणाचा निकाल",
    aiSub: "HH-2024-0847 साठी नमुना निकाल. तुमच्या उत्तरांनुसार तो अजून बदलत नाही.",
    highRisk: "उच्च धोका",
    aiPoint1: "दोन सदस्यांना ताप आणि सांधेदुखी आहे. ही डेंगूची लक्षणे असू शकतात.",
    aiPoint2: "पाणी उघडे साठवले आहे आणि बाहेर पाणी साचले आहे. येथे डास वाढू शकतात.",
    aiPoint3: "खुली गटार आहे.",
    aiPoint4: "एका मुलाचा पोलिओ डोस थकीत आहे.",
    clusterIntel: "या आठवड्यात या रस्त्यावरील 3 घरांचा निकाल असाच होता. येथे आजार पसरत असू शकतो.",
    flagAlert: "शहराला कळवा",
    scheduleFollowup: "3 दिवसांनी पुन्हा भेट द्या",
    close: "पुढचे घर",
    illus: "नमुना माहिती", demoOnly: "फक्त डेमो. काहीही जतन झाले नाही.", noRecord: "या डेमोमध्ये रेकॉर्डिंग उपलब्ध नाही.", record: "व्हॉइस नोट रेकॉर्ड करा", back: "मागे", leaveSurvey: "सर्वेक्षण बंद करा", people: "सदस्य", flagged: "मागील भेटीत उच्च धोका", goOffline: "ऑफलाइन मोड पहा", changeRole: "भूमिका बदला", closed: "सर्वेक्षण बंद केले. काहीही जतन झाले नाही."
  }
};

const Wrap = styled.div`min-height: 100%; background: ${C.cream}; color: ${C.ink}; padding-bottom: 96px; @media (min-width: 801px) { padding-bottom: 40px; }`;
const Bar = styled.header`position: sticky; top: 0; z-index: 90; height: 64px; padding: 0 28px; display: flex; align-items: center; gap: 24px; background: ${C.cream}; border-bottom: 1px solid ${C.line}; .r { margin-left: auto; display: flex; align-items: center; gap: 20px; } .r a { font-size: 14px; font-weight: 700; color: ${C.ink}; padding: 12px 0; text-underline-offset: 4px; } @media (max-width: 800px) { padding: 0 16px; .r a { display: none; } }`;
const Nav = styled.nav`display: flex; button { min-height: 44px; padding: 0 16px; display: flex; align-items: center; justify-content: center; gap: 8px; background: none; border: 0; cursor: pointer; font-size: 15px; font-weight: 700; color: ${C.ink}; transition: background 140ms, color 140ms; svg { width: 18px; height: 18px; } } button:hover { background: ${C.cream2}; } button[aria-current] { background: ${C.ink}; color: ${C.cream}; svg { color: ${C.orange}; } }
  @media (max-width: 800px) { position: fixed; left: 0; right: 0; bottom: 0; z-index: 100; background: ${C.cream}; border-top: 2px solid ${C.ink}; padding-bottom: env(safe-area-inset-bottom); button { flex: 1 1 0; min-width: 0; flex-direction: column; gap: 4px; min-height: 64px; padding: 0 2px; font-size: 13px; svg { width: 22px; height: 22px; } } }`;
const Hero = styled.section`background: ${C.ink}; color: ${C.cream}; padding: 36px 28px 40px; display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: 28px 56px; h1 { font-size: clamp(34px, 5vw, 76px); font-weight: 900; letter-spacing: -0.055em; line-height: 1; margin: 0 0 24px; } &:lang(mr) h1 { letter-spacing: -0.02em; line-height: 1.2; } .n { display: flex; align-items: flex-end; gap: 16px; b { font-size: clamp(110px, 15vw, 220px); font-weight: 900; letter-spacing: -0.075em; line-height: .78; } > span { font-size: 16px; font-weight: 700; } } h3 { font-size: 20px; font-weight: 800; line-height: 1.25; margin: 0 0 4px; } @media (max-width: 800px) { grid-template-columns: minmax(0, 1fr); padding: 26px 16px 30px; }`;
const Block = styled.section`padding: 40px 28px 8px; max-width: 1100px; h1, h2 { font-size: clamp(32px, 4.6vw, 64px); font-weight: 900; letter-spacing: -0.05em; line-height: 1.05; margin: 0 0 22px; } &:lang(mr) h1, &:lang(mr) h2 { letter-spacing: -0.02em; line-height: 1.25; } h3 { font-size: 20px; font-weight: 800; line-height: 1.25; margin: 0 0 4px; } .row { display: flex; flex-wrap: wrap; gap: 14px 28px; align-items: center; justify-content: space-between; } @media (max-width: 800px) { padding: 30px 16px 4px; }`;
const Track = styled.div`height: 18px; background: ${C.line}; margin: 10px 0 26px; i { display: block; height: 100%; background: ${C.orange}; transform-origin: left; animation: tr 900ms cubic-bezier(.16,1,.3,1) both; } @keyframes tr { from { transform: scaleX(0); } }`;
const Stats = styled.div`display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; border-top: 2px solid ${C.ink}; padding: 18px 0 40px; b { display: block; font-size: clamp(52px, 9vw, 130px); font-weight: 900; letter-spacing: -0.07em; line-height: .95; } span { font-size: 16px; font-weight: 700; }`;
const Survey = styled.div`position: fixed; inset: 0; z-index: 200; background: ${C.cream}; color: ${C.ink}; display: flex; flex-direction: column; header { flex: none; height: 64px; padding: 0 12px 0 16px; display: flex; align-items: center; justify-content: space-between; gap: 12px; font-size: 17px; font-weight: 800; } .p { flex: none; display: flex; gap: 4px; padding: 0 16px; i { flex: 1; height: 8px; background: ${C.line}; transition: background 200ms; } i.on { background: ${C.orange}; } } .s { flex: 1; min-height: 0; overflow-y: auto; outline: none; } .in { max-width: 640px; margin: 0 auto; padding: 28px 16px 40px; } h1 { font-size: clamp(32px, 6vw, 56px); font-weight: 900; letter-spacing: -0.05em; line-height: 1.02; margin: 0 0 24px; } &:lang(mr) h1 { letter-spacing: -0.02em; line-height: 1.25; } h3 { font-size: 20px; font-weight: 800; margin: 0 0 6px; } footer { flex: none; border-top: 1px solid ${C.line}; padding: 12px 16px calc(12px + env(safe-area-inset-bottom)); div { max-width: 608px; margin: 0 auto; display: flex; gap: 10px; } button { min-height: 58px; font-size: 17px; } button:last-child { flex: 1; } }`;
const Mic = styled.button`&& { width: 100%; min-height: 200px; border: 2px solid ${C.ink}; background: ${C.orange}; color: ${C.ink}; display: grid; place-items: center; align-content: center; gap: 14px; font-size: 19px; font-weight: 800; cursor: pointer; transition: transform 90ms; svg { width: 64px; height: 64px; } } &&:active { transform: scale(.98); }`;

const VISITS = [
  { hh: 'HH-2024-0847', addr: '14-B Mangalwar Peth', when: 'todayPending', status: 'pending' },
  { hh: 'HH-2024-0842', addr: '7 Rajiv Nagar Colony', when: 'todayLabel', status: 'completed' },
  { hh: 'HH-2024-0831', addr: '3 Gandhi Chowk', when: 'yesterdayLabel', status: 'completed' },
  { hh: 'HH-2024-0819', addr: '22 Siddheshwar Road', when: '18 Mar', status: 'completed' },
  { hh: 'HH-2024-0805', addr: '8 New Colony', when: '18 Mar', status: 'skipped' },
];
const PEOPLE = [['under5', 'labelChildUnder5'], ['kids', 'labelChild518'], ['adults', 'labelAdults'], ['seniors', 'labelSeniors']];
const SYMPTOMS = [['fever', 'symFever'], ['joint', 'symJoint'], ['headache', 'symHeadache'], ['vomit', 'symVomit'], ['diarrhea', 'symDiarrhea'], ['rash', 'symRash']];
const VACCINES = [['child3yr', [['polio', 'overdue'], ['bcg', 'doneTick'], ['measles', 'doneTick']]], ['adult34yr', [['covidBooster', 'dueSoon']]], ['allOthers3', [['stdSchedule', 'upToDate']]]];
const TABS = [['home', 'navHome', FiHome], ['alerts', 'navAlerts', FiBell], ['surveys', 'navSurveys', FiFileText], ['profile', 'navProfile', FiUser]];
const WARD = wardById['Sector-12'];

export default function ASHAField() {
  const navigate = useNavigate();
  const [lang, setLang] = useState(() => localStorage.getItem('asha_lang') || 'mr');
  const [offline, setOffline] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [showPassport, setShowPassport] = useState(false);
  const [showEscalation, setShowEscalation] = useState(false);
  const [surveyStep, setSurveyStep] = useState(null); // null = not in survey
  const [activeTab, setActiveTab] = useState('home');
  const [checks, setChecks] = useState([false, false, false, false, false]);
  const [demoState, setDemoState] = useState({
    fever: true, joint: true, headache: false, vomit: false, diarrhea: false, rash: false,
    stagnantWater: 'yes_front', drinkingSource: 'mun_tap', storage: 'open', toilet: 'indoor', drain: true, advised: true,
    under5: '1', kids: '1', adults: '2', seniors: '1', pregnant: false, disability: false, hospital: false,
    ward: 'Sector-12', house: '14-B', landmark: 'Near Siddheshwar Temple', residents: '5', head: 'Ramesh Thorat', contact: '98XXXXXXXX', days: '3',
  });
  const scroller = useRef(null);
  const opener = useRef(null);

  const t = (key) => (TRANSLATIONS[lang] || TRANSLATIONS.en)[key] || TRANSLATIONS.en[key] || key;
  const toggleDemo = (key) => setDemoState((s) => ({ ...s, [key]: !s[key] }));
  const bind = (key) => ({ id: `as-${key}`, value: demoState[key], onChange: (e) => { const { value } = e.target; setDemoState((s) => ({ ...s, [key]: value })); } });
  const handleLangToggle = () => { const next = lang === 'en' ? 'mr' : 'en'; setLang(next); localStorage.setItem('asha_lang', next); };
  const handleSync = () => { setSyncing(true); setTimeout(() => { setSyncing(false); setOffline(false); toast(t('syncSuccess')); }, 900); };
  const handleEscalation = () => { setShowEscalation(false); toast(t('alertSent'), { duration: 6000 }); };
  const inSurvey = surveyStep !== null;
  const closeSurvey = () => { setSurveyStep(null); setChecks([false, false, false, false, false]); setTimeout(() => opener.current && opener.current.focus(), 0); };

  // Each step starts at the top with focus on its content.
  useEffect(() => { if (surveyStep !== null && scroller.current) { scroller.current.scrollTop = 0; scroller.current.focus({ preventScroll: true }); } }, [surveyStep]);
  const surveyKeys = (e) => {
    if (e.key === 'Escape') { closeSurvey(); return; }
    if (e.key !== 'Tab') return;
    const f = [...e.currentTarget.querySelectorAll('button:not(:disabled), input:not(:disabled), select')];
    const first = f[0]; const last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };

  const allChecked = checks.every(Boolean);
  const pair = (rows) => <Rows>{rows.map(([a, b]) => <li key={a} className="row"><span style={{ fontSize: 17 }}>{a}</span><b style={{ fontSize: 18 }}>{b}</b></li>)}</Rows>;
  const mark = (k) => <b style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 16 }}>{k === 'completed' && <FiCheck aria-hidden="true" />}{t(k)}</b>;
  const toggle = (k, label) => <Switch key={k} type="button" role="switch" aria-checked={demoState[k]} onClick={() => toggleDemo(k)}><span>{t(label)}</span><i aria-hidden="true" /></Switch>;

  return (
    <Wrap lang={lang}>
      <Bar>
        <Link to="/" aria-label="CUE"><Logo height={24} /></Link>
        <Nav aria-label="ASHA">{TABS.map(([k, label, I]) => <button key={k} type="button" aria-current={activeTab === k ? 'page' : undefined} onClick={() => setActiveTab(k)}><I aria-hidden="true" />{t(label)}</button>)}</Nav>
        <div className="r"><Link to="/">{t('changeRole')}</Link><Button $v="line" lang={lang === 'en' ? 'mr' : 'en'} onClick={handleLangToggle}>{t('langToggle')}</Button></div>
      </Bar>

      {activeTab === 'home' && (
        <>
          <Hero>
            <div><h1>{t('briefTitle')}</h1><div className="n"><b><NumberTicker value={WARD.hri} duration={900} /></b><span>{t('briefHRI')}<br />/ 100</span></div><div style={{ marginTop: 26 }}><IllustrativeTag ink>{t('illus')}</IllustrativeTag></div></div>
            <Rows $ink>{['Alert', 'Focus', 'Weather', 'Vaccine'].map((k) => <li key={k}><h3 aria-level={2}>{t(`brief${k}Label`)}</h3><p>{t(`brief${k}Desc`)}</p></li>)}</Rows>
          </Hero>
          <Block>
            <h2>{t('routeTitle')}</h2>
            <b style={{ fontSize: 17 }}>{t('progress')}</b><Track><i style={{ width: '33.3%' }} /></Track>
            <Rows>
              <li className="row"><div><h3>{VISITS[0].addr}</h3><p>{VISITS[0].hh}, 5 {t('people')}</p><div style={{ marginTop: 10 }}><RiskBadge level="HIGH">{t('flagged')}</RiskBadge></div></div><Button ref={opener} style={{ minHeight: 58, fontSize: 17, padding: '0 24px' }} onClick={() => { toast.dismiss(); setSurveyStep(0); }}>{t('startSurvey')} <FiArrowRight aria-hidden="true" /></Button></li>
              <li className="row"><div><h3>{VISITS[1].addr}</h3><p>{VISITS[1].hh}, 3 {t('people')}</p></div>{mark('completed')}</li>
            </Rows>
            <Button $v="ink" $block style={{ minHeight: 60, fontSize: 18, margin: '26px 0' }} onClick={() => setShowEscalation(true)}>{t('escalate')}</Button>
            <div className="row" style={{ paddingBottom: 20 }}><b role="status">{t(offline ? 'offline' : 'online')}</b>{offline ? <Button $v="line" disabled={syncing} onClick={handleSync}>{t('syncNow')}</Button> : <Button $v="line" onClick={() => setOffline(true)}>{t('goOffline')}</Button>}</div>
          </Block>
        </>
      )}

      {activeTab === 'alerts' && (
        <Block><h1>{t('alertsHeader')}</h1><div style={{ marginBottom: 24 }}><IllustrativeTag>{t('illus')}</IllustrativeTag></div>
          <Rows>{[1, 2, 3, 4].map((i) => <li key={i}><h3 style={{ fontSize: 23 }}>{t(`alert${i}Title`)}</h3><p style={{ color: C.ink }}>{t(`alert${i}Desc`)}</p><p>{t(`alert${i}Time`)}</p></li>)}</Rows></Block>
      )}

      {activeTab === 'surveys' && (
        <Block><h1>{t('surveysMonthHeader')}</h1><Stats>{[[47, 'completed'], [8, 'pending'], [2, 'skipped']].map(([n, k]) => <div key={k}><b>{n}</b><span>{t(k)}</span></div>)}</Stats>
          <h2>{t('recentSurveys')}</h2><Rows>{VISITS.map((v) => <li key={v.hh} className="row"><div><h3>{v.addr}</h3><p>{v.hh}, {t(v.when)}</p></div>{mark(v.status)}</li>)}</Rows>
          <div style={{ margin: '20px 0' }}><IllustrativeTag>{t('illus')}</IllustrativeTag></div></Block>
      )}

      {activeTab === 'profile' && (
        <Block><h1 style={{ marginBottom: 10 }}>{t('workerName')}</h1><p style={{ fontSize: 17, color: C.grey, marginBottom: 20 }}>{t('workerId')}</p>
          <Button style={{ minHeight: 54, marginBottom: 40 }} onClick={() => setShowPassport(true)}>{t('viewPassport')}</Button>
          <h2>{t('workSummary')}</h2>{pair([[t('surveysMonthLabel'), '47'], [t('surveyStreakLabel'), t('streakVal')], [t('hhCoverage'), '78%'], [t('escalationsRaised'), '3']])}
          <h2 style={{ marginTop: 44 }}>{t('detailsLabel')}</h2>{pair([[t('supervisorLabel'), t('passportSupervisorVal')], [t('wardAssignLabel'), t('wardAssignVal')], [t('activeSinceLabel'), t('passportSinceVal')], [t('helplineLabel'), t('passportHelplineVal')]])}
          <div className="row" style={{ margin: '24px 0' }}><IllustrativeTag>{t('illus')}</IllustrativeTag><Button $v="line" onClick={() => navigate('/asha-welcome')}>{t('signOut')}</Button></div></Block>
      )}

      {inSurvey && (
        <Survey role="dialog" aria-modal="true" aria-label={surveyStep === 7 ? t('aiDebrief') : t('startSurvey')} lang={lang} onKeyDown={surveyKeys}>
          <header><span>{surveyStep > 0 && surveyStep < 7 ? `${surveyStep} / 6` : ''}</span><IconButton aria-label={t('leaveSurvey')} onClick={closeSurvey}><FiX size={24} /></IconButton></header>
          <div className="p" aria-hidden="true">{[1, 2, 3, 4, 5, 6].map((i) => <i key={i} className={i <= surveyStep ? 'on' : ''} />)}</div>
          <div className="s" ref={scroller} tabIndex={-1}><div className="in" key={surveyStep}>
            <h1>{surveyStep === 0 ? t('beforeBegin') : surveyStep === 7 ? t('aiDebrief') : t(`step${surveyStep}Title`)}</h1>
            {surveyStep === 0 && <><p style={{ fontSize: 17, marginBottom: 18 }}>{t('contextualAlert')}</p><Choices $min="100%">{checks.map((on, i) => <Choice as="label" key={i} style={{ minHeight: 68 }}><input type="checkbox" checked={on} onChange={() => setChecks(checks.map((c, j) => (j === i ? !c : c)))} />{t(`step0_${i + 1}`)}</Choice>)}</Choices></>}
            {surveyStep === 1 && <>
              <Field><label htmlFor="as-ward">{t('labelSector')}</label><Select {...bind('ward')}><option value="Sector-12">{t('sectorOpt1')}</option><option value="Sector-11">{t('sectorOpt2')}</option></Select></Field>
              <Field><label htmlFor="as-house">{t('labelHouseNo')}</label><Input type="text" {...bind('house')} /></Field>
              <Field><label htmlFor="as-id">{t('labelHHId')}</label><Input id="as-id" type="text" readOnly value="HH-2024-0847" style={{ background: C.cream2 }} /></Field>
              <Field><label htmlFor="as-landmark">{t('labelLandmark')}</label><Input type="text" {...bind('landmark')} /></Field>
              <Field><label htmlFor="as-residents">{t('labelResidents')}</label><Input type="number" min="1" inputMode="numeric" {...bind('residents')} /></Field>
              <Field><label htmlFor="as-head">{t('labelResName')}</label><Input type="text" {...bind('head')} /></Field>
              <Field><label htmlFor="as-contact">{t('labelContact')}</label><Input type="tel" {...bind('contact')} /></Field>
            </>}
            {surveyStep === 2 && <>
              {PEOPLE.map(([k, label]) => <Field key={k} role="group" aria-label={t(label)}><span className="label">{t(label)}</span><div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 8 }}>{['0', '1', '2', '3+'].map((n) => <Button key={n} $v={demoState[k] === n ? 'ink' : 'line'} aria-pressed={demoState[k] === n} style={{ minHeight: 58, fontSize: 20 }} onClick={() => setDemoState((s) => ({ ...s, [k]: n }))}>{n}</Button>)}</div></Field>)}
              <div style={{ marginTop: 28 }}>{toggle('pregnant', 'pregnantWomen')}{toggle('disability', 'memberDisability')}</div>
            </>}
            {surveyStep === 3 && <>
              <Choices $min="220px">{SYMPTOMS.map(([k, label]) => <Choice key={k} type="button" aria-pressed={demoState[k]} style={{ minHeight: 68 }} onClick={() => toggleDemo(k)}>{t(label)}</Choice>)}</Choices>
              <Field><label htmlFor="as-days">{t('labelSymDuration')}</label><Input type="number" min="0" inputMode="numeric" {...bind('days')} /></Field>
              <div style={{ marginTop: 24 }}>{toggle('hospital', 'hospitalisation')}</div>
            </>}
            {surveyStep === 4 && <>
              <Field><label htmlFor="as-drinkingSource">{t('labelDrinkSrc')}</label><Select {...bind('drinkingSource')}><option value="mun_tap">{t('optMunTap')}</option><option value="well">{t('optWell')}</option><option value="tanker">{t('optTanker')}</option></Select></Field>
              <Field><label htmlFor="as-storage">{t('labelWaterStorage')}</label><Select {...bind('storage')}><option value="closed">{t('optClosed')}</option><option value="open">{t('optOpenFlagged')}</option></Select></Field>
              <Field><label htmlFor="as-stagnantWater">{t('labelStagnant')}</label><Select {...bind('stagnantWater')}><option value="none">{t('optNo')}</option><option value="yes_front">{t('optYesFront')}</option><option value="yes_back">{t('optYesBack')}</option></Select></Field>
              <Field><label htmlFor="as-toilet">{t('labelToilet')}</label><Select {...bind('toilet')}><option value="indoor">{t('optIndoor')}</option><option value="public">{t('optPublic')}</option></Select></Field>
              <div style={{ marginTop: 24 }}>{toggle('drain', 'openDrain')}</div>
            </>}
            {surveyStep === 5 && <>
              {VACCINES.map(([who, list]) => <div key={who} style={{ marginBottom: 28 }}><h3>{t(who)}</h3><Rows>{list.map(([v, s]) => { const due = s === 'overdue' || s === 'dueSoon'; return <li key={v} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, fontSize: 17 }}>{t(v)}{due ? <RiskBadge level={s === 'overdue' ? 'HIGH' : 'MODERATE'}>{t(s)}</RiskBadge> : <b style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}><FiCheck aria-hidden="true" />{t(s)}</b>}</li>; })}</Rows></div>)}
              {toggle('advised', 'advisedVaccines')}
            </>}
            {surveyStep === 6 && <><p style={{ fontSize: 17, marginBottom: 22, lineHeight: 1.5 }}>{t('voiceNoteDesc')}</p><Mic type="button" onClick={() => toast(t('noRecord'))}><FiMic aria-hidden="true" />{t('record')}</Mic></>}
            {surveyStep === 7 && <>
              <div style={{ background: C.red, color: '#fff', padding: '24px 22px', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16 }}><span style={{ fontSize: 130, fontWeight: 900, letterSpacing: '-0.07em', lineHeight: 0.8 }}><NumberTicker value={82} duration={800} /></span><b style={{ fontSize: 24, textAlign: 'right', lineHeight: 1.2 }}>{t('highRisk')}<br /><small style={{ fontSize: 16 }}>/ 100</small></b></div>
              <div style={{ margin: '16px 0 22px' }}><IllustrativeTag>{t('illus')}</IllustrativeTag><p style={{ fontSize: 16, lineHeight: 1.5, marginTop: 10 }}>{t('aiSub')}</p></div>
              <Rows>{[1, 2, 3, 4].map((i) => <li key={i} style={{ fontSize: 18, fontWeight: 700, lineHeight: 1.4 }}>{t(`aiPoint${i}`)}</li>)}</Rows>
              <p style={{ background: C.cream2, padding: '18px 20px', fontSize: 17, lineHeight: 1.5, margin: '18px 0' }}>{t('clusterIntel')}</p>
              <div style={{ display: 'grid', gap: 10 }}><Button $v="ink" $block style={{ minHeight: 58, fontSize: 17 }} onClick={handleEscalation}>{t('flagAlert')}</Button><Button $v="line" $block style={{ minHeight: 58, fontSize: 17 }} onClick={() => toast(t('demoOnly'))}>{t('scheduleFollowup')}</Button></div>
            </>}
          </div></div>
          <footer><div>
            {surveyStep > 0 && surveyStep < 7 && <Button $v="line" aria-label={t('back')} onClick={() => setSurveyStep(surveyStep - 1)}><FiArrowLeft size={20} aria-hidden="true" /></Button>}
            {surveyStep === 7 ? <Button onClick={closeSurvey}>{t('close')}</Button> : <Button disabled={surveyStep === 0 && !allChecked} onClick={() => setSurveyStep(surveyStep + 1)}>{t(surveyStep === 0 ? 'startSurvey' : surveyStep === 6 ? 'submit' : 'next')}</Button>}
          </div></footer>
        </Survey>
      )}

      <Dialog open={showEscalation} onClose={() => setShowEscalation(false)} title={t('escalationTitle')} width={560}>
        <div style={{ padding: '20px 24px 26px', display: 'grid', gap: 10 }}>{['critPatient', 'diseaseCluster', 'infraEmerg'].map((k) => <Button key={k} $v="line" $block style={{ minHeight: 72, fontSize: 18, justifyContent: 'space-between', textAlign: 'left', whiteSpace: 'normal' }} onClick={handleEscalation}>{t(k)}<FiArrowRight aria-hidden="true" style={{ flex: 'none' }} /></Button>)}</div>
      </Dialog>

      <Dialog open={showPassport} onClose={() => setShowPassport(false)} title={t('passportAuth')} width={520}>
        <div style={{ padding: '18px 24px 26px' }}><IllustrativeTag>{t('passportHeader')}</IllustrativeTag><p style={{ fontSize: 40, fontWeight: 900, lineHeight: 1.15, margin: '20px 0 4px' }}>{t('workerName')}</p><p style={{ fontSize: 16, color: C.grey, marginBottom: 20 }}>{t('workerId')}</p>
          <Rows>{['Ward', 'Since', 'Supervisor', 'Helpline'].map((k) => <li key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: 16, fontSize: 17 }}><span>{t(`passport${k}Label`)}</span><b style={{ textAlign: 'right' }}>{t(`passport${k}Val`)}</b></li>)}</Rows>
          <p style={{ fontSize: 15, lineHeight: 1.5, marginTop: 14 }}>{t('passportFooter')}</p></div>
      </Dialog>
    </Wrap>
  );
}
