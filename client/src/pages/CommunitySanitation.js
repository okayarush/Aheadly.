import React, { useState, useEffect } from "react";
import styled from "styled-components";
import { MapContainer, TileLayer, GeoJSON, useMapEvents, Marker } from "react-leaflet";
import L from "leaflet";
import { FiCamera } from "react-icons/fi";
import { toast } from "react-hot-toast";
import { CommunitySanitationManager } from "../utils/CommunitySanitationManager";
import { CommunityIntelligenceManager } from "../utils/CommunityIntelligenceManager";
import { getSectorID } from "../utils/HospitalRegistry";
import "leaflet/dist/leaflet.css";
import CommunityLayout from "../components/layout/CommunityLayout";
import { C } from "../cue/tokens";
import { T, glass } from "../cue/theme";
import { ISSUE_ICONS } from "../cue/glass/icons";
import { useAppearance } from "../cue/appearance";
import { PageHead } from "../cue/Page";
import { Choice, Choices, Field, Select } from "../cue/Form";
import { Button } from "../cue/ui";
import { MAP_TILES, TILE_CREDIT } from "../cue/map/LeafletWardField";
import { WARDS, wardNo } from "../cue/map/wardModel";

const Grid = styled.div`display: grid; grid-template-columns: minmax(0, 6fr) minmax(0, 5fr); gap: 14px; padding: 8px 28px 30px; .map { position: relative; min-height: 540px; border-radius: 24px; overflow: hidden; box-shadow: var(--t-lift); isolation: isolate; } .map .leaflet-container { position: absolute; inset: 0; } .tip { position: absolute; z-index: 500; left: 12px; top: 12px; ${glass} border-radius: 13px; font-size: 14px; font-weight: 600; padding: 9px 14px; pointer-events: none; } form { padding: 22px; min-width: 0; border-radius: 24px; background: ${T.surface}; box-shadow: var(--t-lift); align-self: start; } @media (max-width: 1024px) { grid-template-columns: minmax(0, 1fr); .map { min-height: 350px; } } @media (max-width: 640px) { padding: 8px 12px 20px; form { padding: 18px 16px; } }`;
const File = styled.label`position: relative; display: flex !important; align-items: center; gap: 12px; min-height: 54px; padding: 0 16px; border: 1.5px dashed var(--t-field); border-radius: 14px; cursor: pointer; font-size: 15px; font-weight: 500 !important; margin: 0 !important; overflow: hidden; transition: background 140ms; svg { color: ${T.action}; } &:hover { background: ${T.fill}; } &:has(input:focus-visible) { outline: 3px solid var(--t-focus); outline-offset: 2px; } input { position: absolute; inset: 0; opacity: 0; cursor: pointer; }`;

const CARTO_KEY = process.env.REACT_APP_CARTO_API_KEY || "cb1_3hlv_1_982b84f1e84c5c6d42d8bd17";
const ISSUES = [["Uncollected Garbage", "Uncollected garbage"], ["Open Drain / Sewage", "Open drain or sewage"], ["Stagnant Water", "Standing water"], ["Overflowing Public Bin", "Overflowing bin"], ["Broken Public Toilet", "Broken public toilet"]];
const pinIcon = L.divIcon({ className: "", html: `<div style="width:20px;height:20px;border-radius:50%;background:#0B62CC;border:3px solid #fff;box-shadow:0 0 0 1px ${C.ink},0 4px 12px rgba(0,0,0,.35)"></div>`, iconSize: [22, 22], iconAnchor: [11, 11] });

// Simple ray-casting point-in-polygon (GeoJSON coords are [lng, lat])
function pointInRing(lng, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if ((yi > lat) !== (yj > lat) && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

function findWardName(lat, lng, wardsGeoJSON) {
  if (!wardsGeoJSON?.features) return null;
  for (const feature of wardsGeoJSON.features) {
    const { type, coordinates } = feature.geometry;
    const polygons = type === 'Polygon' ? [coordinates] : coordinates;
    for (const poly of polygons) {
      if (pointInRing(lng, lat, poly[0])) return feature.properties.Name;
    }
  }
  return null;
}

function LocationMarker({ position, wards, onMapClick }) {
  useMapEvents({ click(e) { onMapClick(e.latlng, findWardName(e.latlng.lat, e.latlng.lng, wards)); } });
  return position === null ? null : <Marker position={position} icon={pinIcon} keyboard={false} />;
}

const CommunitySanitation = () => {
    const [wards, setWards] = useState(null);
    const [cityBoundary, setCityBoundary] = useState(null);
    const [activeSector, setActiveSector] = useState(null);
    
    // Form States
    const [formData, setFormData] = useState({
        sector: "",
        issue_type: "Uncollected Garbage",
        latitude: null,
        longitude: null,
        image: null
    });

    const dark = useAppearance() === 'dark';
    const solapurCenter = [17.6599, 75.9064];

    useEffect(() => {
        CommunitySanitationManager.initializeData();
        fetch("/solapur_wards.geojson").then(res => res.json()).then(setWards);
        fetch("/solapur_city_boundary.geojson").then(res => res.json()).then(setCityBoundary);
    }, []);

    const getWardStyle = (feature) => {
        const on = activeSector && getSectorID(feature.properties.Name) === activeSector;
        return { fillColor: dark ? '#7DBBFF' : '#0B62CC', weight: on ? 2.5 : 1, color: on ? (dark ? '#7DBBFF' : '#0B62CC') : dark ? '#9AA3B2' : '#5B6B7B', opacity: 0.85, fillOpacity: on ? 0.28 : 0.04 };
    };

    const handleMapClick = (latlng, wardName) => {
      const sectorId = getSectorID(wardName);
      setActiveSector(sectorId);
      setFormData(prev => ({
          ...prev,
          sector: sectorId,
          latitude: latlng.lat,
          longitude: latlng.lng
      }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!formData.latitude) {
            toast.error("Select a location on the map or choose a ward first.");
            return;
        }

        const newReport = {
            sector: formData.sector,
            issue_type: formData.issue_type,
            note: "Citizen mobile report",
            latitude: formData.latitude,
            longitude: formData.longitude,
            has_proof: !!formData.image
        };

        CommunitySanitationManager.addReport(newReport);
        CommunityIntelligenceManager.refresh(); // invalidate merged risk cache
        toast.success("Report added. It now shows on the ward map in this browser.");

        setFormData({
            sector: "",
            issue_type: "Uncollected Garbage",
            latitude: null,
            longitude: null,
            image: null
        });
        setActiveSector(null);
    };

    // Keyboard route to the same handler: drop the pin near the middle of a ward.
    const pickWard = (id) => {
        const f = wards && wards.features.find((x) => getSectorID(x.properties.Name) === id); if (!f) return;
        const { type, coordinates } = f.geometry; const ring = (type === 'Polygon' ? coordinates : coordinates[0])[0];
        const xs = ring.map((q) => q[0]); const ys = ring.map((q) => q[1]);
        handleMapClick({ lat: (Math.min(...ys) + Math.max(...ys)) / 2, lng: (Math.min(...xs) + Math.max(...xs)) / 2 }, f.properties.Name);
    };

    return (
        <CommunityLayout>
            <PageHead><h1>Report a sanitation issue</h1><p>Select the issue and location.<span data-fine> In this demonstration the report is saved only in this browser and no team is notified.</span></p></PageHead>
            <Grid>
                <div className="map">
                    <div className="tip">{activeSector ? wardNo(activeSector) : "Select a location on the map"}</div>
                    <MapContainer center={solapurCenter} zoom={12} zoomControl={false} scrollWheelZoom={false}>
                        <TileLayer key={dark ? 'd' : 'l'} url={MAP_TILES(CARTO_KEY, dark ? 'dark_all' : 'light_all')} attribution={TILE_CREDIT} />
                        {cityBoundary && <GeoJSON data={cityBoundary} style={{ color: dark ? '#C9D0DB' : C.ink, weight: 1.5, fill: false }} interactive={false} />}
                        {wards && <GeoJSON key={`${activeSector || "none"}${dark}`} data={wards} style={getWardStyle} />}
                        <LocationMarker position={formData.latitude ? { lat: formData.latitude, lng: formData.longitude } : null} wards={wards} onMapClick={handleMapClick} />
                    </MapContainer>
                </div>
                <form onSubmit={handleSubmit}>
                    <Field role="group" aria-labelledby="iss"><span className="label" id="iss">Issue</span><Choices $min="190px">{ISSUES.map(([v, t]) => { const I = ISSUE_ICONS[v]; return <Choice as="label" key={v}><I size={22} aria-hidden="true" /><input type="radio" name="issue" value={v} checked={formData.issue_type === v} onChange={() => setFormData({ ...formData, issue_type: v })} />{t}</Choice>; })}</Choices></Field>
                    <Field><label htmlFor="rw">Location: select on the map or choose a ward</label><Select id="rw" value={formData.sector || ""} onChange={(e) => pickWard(e.target.value)}><option value="" disabled>Choose a ward</option>{[...WARDS].sort((a, b) => a.id.localeCompare(b.id)).map((w) => <option key={w.id} value={w.id}>{w.no}{w.label && `, ${w.label}`}</option>)}</Select></Field>
                    <Field><span className="label">Photo (optional)</span><File><FiCamera size={20} aria-hidden="true" />{formData.image ? "Photo attached" : "Attach photo"}<input type="file" accept="image/*" onChange={(e) => setFormData({ ...formData, image: e.target.files[0] })} /></File></Field>
                    <Button type="submit" $block style={{ marginTop: 28, minHeight: 44, fontSize: 15 }}>Save report to this browser</Button>
                </form>
            </Grid>
        </CommunityLayout>
    );
};

export default CommunitySanitation;
