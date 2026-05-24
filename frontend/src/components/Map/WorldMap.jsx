import React, { useMemo, useRef } from "react";
import { MapContainer, TileLayer, GeoJSON } from "react-leaflet";
import { useVasudevStore } from "../../store/vasudevStore";
import { usePulseData } from "../../hooks/usePulseData";
import { useWorldGeo, featureCountryCode, featureCountryName } from "../../hooks/useWorldGeo";
import { DARK_MAP_TILES, LIGHT_MAP_TILES, SATELLITE_MAP_TILES } from "../../utils/constants";
import { pulseColor, pulseLabel } from "../../utils/colorScale";
import EventMarkers from "./EventMarkers";
import TimeMachine from "./TimeMachine";

const TILE_BY_STYLE = {
  dark: DARK_MAP_TILES,
  light: LIGHT_MAP_TILES,
  satellite: SATELLITE_MAP_TILES,
};

export default function WorldMap() {
  const pulseData = usePulseData();
  const worldGeo = useWorldGeo();
  const selectCountry = useVasudevStore((s) => s.selectCountry);
  const mapStyle = useVasudevStore((s) => s.mapStyle);
  const setMapStyle = useVasudevStore((s) => s.setMapStyle);

  const byCode = useMemo(() => {
    const m = {};
    for (const c of pulseData) m[c.country_code] = c;
    return m;
  }, [pulseData]);

  const geoKey = useMemo(
    () => pulseData.map((c) => `${c.country_code}:${c.pulse_score}`).join("|"),
    [pulseData]
  );

  const styleFor = (feature) => {
    const code = featureCountryCode(feature);
    const data = code ? byCode[code] : null;
    if (!data) {
      return {
        fillColor: "#1a1a28",
        fillOpacity: 0.45,
        color: "#1e1e2e",
        weight: 0.4,
      };
    }
    return {
      fillColor: data.color || pulseColor(data.pulse_score),
      fillOpacity: 0.72,
      color: "#0a0a0f",
      weight: 0.5,
    };
  };

  const onEachFeature = (feature, layer) => {
    const code = featureCountryCode(feature);
    const name = featureCountryName(feature);
    const data = code ? byCode[code] : null;

    const tooltipHtml = data
      ? `<div style="font-family:Inter,sans-serif">
           <strong>${name}</strong><br/>
           <span style="font-family:Space Mono,monospace;color:${data.color}">
             ${data.pulse_score} · ${data.label}
           </span>
         </div>`
      : `<div style="font-family:Inter,sans-serif;color:#888">
           <strong>${name}</strong><br/>No data
         </div>`;
    layer.bindTooltip(tooltipHtml, { sticky: true, direction: "top" });

    layer.on({
      click: () => {
        if (data) selectCountry(data);
        else if (code) selectCountry({ country_code: code, country_name: name });
      },
      mouseover: (e) => {
        e.target.setStyle({ weight: 1.4, color: "#22c55e", fillOpacity: 0.85 });
        e.target.bringToFront();
      },
      mouseout: (e) => e.target.setStyle(styleFor(feature)),
    });
  };

  return (
    <div className="world-map">
      <TimeMachine />
      <MapContainer
        center={[20, 0]}
        zoom={2}
        minZoom={2}
        worldCopyJump
        preferCanvas
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer url={TILE_BY_STYLE[mapStyle]} attribution="&copy; OpenStreetMap, CARTO" />
        {worldGeo && (
          <GeoJSON
            key={geoKey || "geo"}
            data={worldGeo}
            style={styleFor}
            onEachFeature={onEachFeature}
          />
        )}
        <EventMarkers />
      </MapContainer>

      <div className="map-style-toggle">
        {["dark", "light", "satellite"].map((style) => (
          <button
            key={style}
            className={mapStyle === style ? "active" : ""}
            onClick={() => setMapStyle(style)}
          >
            {style}
          </button>
        ))}
      </div>

      <PulseLegend />
    </div>
  );
}

function PulseLegend() {
  const buckets = [
    { range: "0–20", label: "Quiet", color: "#22c55e" },
    { range: "21–40", label: "Normal", color: "#84cc16" },
    { range: "41–60", label: "Elevated", color: "#eab308" },
    { range: "61–80", label: "Significant", color: "#f97316" },
    { range: "81–100", label: "Critical", color: "#ef4444" },
  ];
  return (
    <div className="pulse-legend">
      <div className="pulse-legend-title">Pulse</div>
      {buckets.map((b) => (
        <div key={b.label} className="pulse-legend-row">
          <span className="swatch" style={{ background: b.color }} />
          <span className="range">{b.range}</span>
          <span className="lbl">{b.label}</span>
        </div>
      ))}
    </div>
  );
}
