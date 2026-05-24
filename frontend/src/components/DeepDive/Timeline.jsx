import React from "react";

export default function Timeline({ events }) {
  if (!Array.isArray(events) || !events.length) return null;
  return (
    <div className="timeline">
      <h3 style={{ fontFamily: "Syne, sans-serif", marginBottom: 12 }}>Timeline</h3>
      {events.map((e, i) => (
        <div key={i} className="timeline-item">
          <div className="date">{e.date}</div>
          <div className="event">{e.event}</div>
        </div>
      ))}
    </div>
  );
}
