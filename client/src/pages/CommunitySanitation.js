import React, { useState, useEffect } from "react";
import styled from "styled-components";
import { MapContainer, TileLayer, GeoJSON, useMapEvents, Marker } from "react-leaflet";
import L from "leaflet";
import { FiArrowRight, FiCamera } from "react-icons/fi";
import { toast } from "react-hot-toast";
import { CommunitySanitationManager } from "../utils/CommunitySanitationManager";
import { CommunityIntelligenceManager } from "../utils/CommunityIntelligenceManager";
import { getSectorID } from "../utils/HospitalRegistry";
import "leaflet/dist/leaflet.css";
import CommunityLayout from "../components/layout/CommunityLayout";
import { C } from "../cue/tokens";
import { PageHead } from "../cue/Page";
import { Choice, Choices, Field, Select } from "../cue/Form";
import { Button } from "../cue/ui";
import { DARK_TILES, TILE_CREDIT } from "../cue/map/LeafletWardField";
import { WARDS, wardNo } from "../cue/map/wardModel";

const Grid = styled.div`display: grid; grid-template-columns: minmax(0, 6fr) minmax(0, 5fr); border-top: 1px solid ${C.line}; .map { position: relative; min-height: 620px; background: ${C.ink}; } .map .leaflet-container { position: absolute; inset: 0; background: ${C.ink}; } .tip { position: absolute; z-index: 500; left: 0; top: 0; background: ${C.orange}; color: ${C.ink}; font-size: 16px; font-weight: 800; padding: 13px 16px; pointer-events: none; } form { padding: 32px 28px 48px; min-width: 0; } @media (max-width: 1024px) { grid-template-columns: minmax(0, 1fr); .map { min-height: 380px; } } @media (max-width: 640px) { form { padding: 26px 16px 32px; } }`;
const File = styled.label`position: relative; display: flex !important; align-items: center; gap: 12px; min-height: 60px; padding: 0 16px; border: 1.5px dashed ${C.ink}; cursor: pointer; font-size: 16px; font-weight: 700; margin: 0 !important; overflow: hidden; &:hover { background: ${C.cream2}; } &:has(input:focus-visible) { outline: 3px solid ${C.orange}; outline-offset: 2px; } input { position: absolute; inset: 0; opacity: 0; cursor: pointer; }`;

const CARTO_KEY = process.env.REACT_APP_CARTO_API_KEY || "cb1_3hlv_1_982b84f1e84c5c6d42d8bd17";
const ISSUES = [["Uncollected Garbage", "Uncollected garbage"], ["Open Drain / Sewage", "Open drain or sewage"], ["Stagnant Water", "Standing water"], ["Overflowing Public Bin", "Overflowing bin"], ["Broken Public Toilet", "Broken public toilet"]];
const pinIcon = L.divIcon({ className: "", html: `<div style="width:22px;height:22px;background:${C.orange};border:4px solid ${C.ink};outline:2px solid ${C.cream}"></div>`, iconSize: [22, 22], iconAnchor: [11, 11] });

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

    const solapurCenter = [17.6599, 75.9064];

    useEffect(() => {
        CommunitySanitationManager.initializeData();
        fetch("/solapur_wards.geojson").then(res => res.json()).then(setWards);
        fetch("/solapur_city_boundary.geojson").then(res => res.json()).then(setCityBoundary);
    }, []);

    const getWardStyle = (feature) => {
        const on = activeSector && getSectorID(feature.properties.Name) === activeSector;
        return { fillColor: on ? C.orange : C.cream, weight: 1.2, color: C.cream, opacity: 0.55, fillOpacity: on ? 0.45 : 0.08 };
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
            toast.error("Choose a place on the map or a ward first.");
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
            <PageHead><h1>Report a problem</h1><p>Garbage, standing water or an open drain. In this demo your report appears on the city map in this browser. No team is sent.</p></PageHead>
            <Grid>
                <div className="map">
                    <div className="tip">{activeSector ? wardNo(activeSector) : "Tap the place on the map"}</div>
                    <MapContainer center={solapurCenter} zoom={12} zoomControl={false} scrollWheelZoom={false}>
                        <TileLayer url={DARK_TILES(CARTO_KEY)} attribution={TILE_CREDIT} />
                        {cityBoundary && <GeoJSON data={cityBoundary} style={{ color: C.cream, weight: 2, fill: false }} interactive={false} />}
                        {wards && <GeoJSON key={activeSector || "none"} data={wards} style={getWardStyle} />}
                        <LocationMarker position={formData.latitude ? { lat: formData.latitude, lng: formData.longitude } : null} wards={wards} onMapClick={handleMapClick} />
                    </MapContainer>
                </div>
                <form onSubmit={handleSubmit}>
                    <Field role="group" aria-labelledby="iss"><span className="label" id="iss">What is wrong?</span><Choices $min="190px">{ISSUES.map(([v, t]) => <Choice as="label" key={v}><input type="radio" name="issue" value={v} checked={formData.issue_type === v} onChange={() => setFormData({ ...formData, issue_type: v })} />{t}</Choice>)}</Choices></Field>
                    <Field><label htmlFor="rw">Where is it? Tap the map or choose a ward</label><Select id="rw" value={formData.sector || ""} onChange={(e) => pickWard(e.target.value)}><option value="" disabled>Choose a ward</option>{[...WARDS].sort((a, b) => a.id.localeCompare(b.id)).map((w) => <option key={w.id} value={w.id}>{w.no}{w.label && `, ${w.label}`}</option>)}</Select></Field>
                    <Field><span className="label">Photo, if you have one</span><File><FiCamera size={20} aria-hidden="true" />{formData.image ? "Photo added" : "Add a photo"}<input type="file" accept="image/*" onChange={(e) => setFormData({ ...formData, image: e.target.files[0] })} /></File></Field>
                    <Button type="submit" $block style={{ marginTop: 28, minHeight: 60, fontSize: 18 }}>Send the report <FiArrowRight aria-hidden="true" /></Button>
                </form>
            </Grid>
        </CommunityLayout>
    );
};

export default CommunitySanitation;
