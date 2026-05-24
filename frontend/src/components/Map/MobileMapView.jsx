import React, { useMemo } from "react";
import { MapContainer, TileLayer, GeoJSON } from "react-leaflet";
import { useVasudevStore } from "../../store/vasudevStore";
import { useWorldGeo, featureCountryCode, featureCountryName } from "../../hooks/useWorldGeo";
import { DARK_MAP_TILES } from "../../utils/constants";
import { pulseColor, pulseLabel } from "../../utils/colorScale";

export default function MobileMapView() {
  const pulseData = useVasudevStore((s) => s.pulseData);
  const selectCountry = useVasudevStore((s) => s.selectCountry);
  const globalPulse = useVasudevStore((s) => s.globalPulse);
  const worldGeo = useWorldGeo();

  const byCode = useMemo(() => {
    const m = {};
    for (const c of pulseData) m[c.country_code] = c;
    return m;
  }, [pulseData]);

  const geoKey = useMemo(
    () => pulseData.map((c) => `${c.country_code}:${c.pulse_score}`).join("|"),
    [pulseData]
  );

  const sorted = useMemo(
    () => [...pulseData].sort((a, b) => (b.pulse_score || 0) - (a.pulse_score || 0)).slice(0, 30),
    [pulseData]
  );

  const styleFor = (feature) => {
    const code = featureCountryCode(feature);
    const data = code ? byCode[code] : null;
    if (!data) {
      return { fillColor: "#1a1a28", fillOpacity: 0.5, color: "#1e1e2e", weight: 0.3 };
    }
    return {
      fillColor: data.color || pulseColor(data.pulse_score),
      fillOpacity: 0.78,
      color: "#0a0a0f",
      weight: 0.3,
    };
  };

  const onEachFeature = (feature, layer) => {
    const code = featureCountryCode(feature);
    const name = featureCountryName(feature);
    const data = code ? byCode[code] : null;
    layer.on("click", () => {
      if (data) selectCountry(data);
      else if (code) selectCountry({ country_code: code, country_name: name });
    });
  };

  return (
    <div className="mobile-map-view">
      <div className="mini-map-container" style={{ height: "40vh" }}>
        <MapContainer
          center={[20, 0]}
          zoom={1}
          zoomControl={false}
          dragging={false}
          scrollWheelZoom={false}
          doubleClickZoom={false}
          attributionControl={false}
          preferCanvas
          style={{ height: "100%", width: "100%" }}
        >
          <TileLayer url={DARK_MAP_TILES} />
          {worldGeo && (
            <GeoJSON
              key={geoKey || "geo"}
              data={worldGeo}
              style={styleFor}
              onEachFeature={onEachFeature}
            />
          )}
        </MapContainer>
        <div className="map-hint">Tap a country for details</div>
      </div>

      <div className="global-pulse-bar">
        <span>🌍 Global Pulse</span>
        <span className="font-mono" style={{ color: pulseColor(globalPulse) }}>
          {globalPulse ?? "–"} · {pulseLabel(globalPulse)}
        </span>
      </div>

      <div className="mobile-country-list">
        <h3>Most Active Today</h3>
        {sorted.map((country) => (
          <MobileCountryRow
            key={country.country_code}
            country={country}
            onClick={() => selectCountry(country)}
          />
        ))}
        {!sorted.length && (
          <div style={{ padding: 24, color: "#666", textAlign: "center" }}>
            Loading the planet…
          </div>
        )}
      </div>
    </div>
  );
}

function MobileCountryRow({ country, onClick }) {
  return (
    <button className="mobile-country-row" onClick={onClick}>
      <div className="country-row-left">
        <div className="pulse-dot" style={{ background: country.color }} />
        <span className="country-name">{country.country_name}</span>
      </div>
      <div className="country-row-right">
        <span className="pulse-score">{country.pulse_score}</span>
        <span className="pulse-label" style={{ color: country.color }}>
          {country.label}
        </span>
        <span className="chevron">›</span>
      </div>
    </button>
  );
}
