import React, { useEffect, useState } from "react";
import { Marker, Popup } from "react-leaflet";
import L from "leaflet";
import { API_BASE } from "../../utils/constants";

const iconCache = {};
function makeIcon(emoji) {
  if (iconCache[emoji]) return iconCache[emoji];
  const icon = L.divIcon({
    className: "event-emoji-marker",
    html: `<div style="font-size:18px;line-height:1">${emoji}</div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
  iconCache[emoji] = icon;
  return icon;
}

export default function EventMarkers() {
  const [disasters, setDisasters] = useState([]);

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_BASE}/events/feed?category=disaster`)
      .then((r) => r.json())
      .then((d) => {
        if (cancelled) return;
        setDisasters(d.items || []);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  return (
    <>
      {disasters
        .filter((d) => d.lat && d.lon)
        .map((d, i) => (
          <Marker key={i} position={[d.lat, d.lon]} icon={makeIcon(d.category_emoji || "⚠️")}>
            <Popup>
              <strong>{d.title}</strong>
              <br />
              <small>{d.source}</small>
            </Popup>
          </Marker>
        ))}
    </>
  );
}
