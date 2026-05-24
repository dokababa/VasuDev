import React from "react";
import { pulseColor, pulseLabel } from "../../utils/colorScale";

export default function PulseScore({ score, label, showLabel = true }) {
  const color = pulseColor(score);
  const lbl = label || pulseLabel(score);
  return (
    <span className="pulse-score-badge" style={{ borderColor: color }}>
      <span style={{ width: 8, height: 8, borderRadius: 4, background: color }} />
      <strong>{score ?? "–"}</strong>
      {showLabel && <span style={{ color }}>{lbl}</span>}
    </span>
  );
}

export function PulseScoreMini({ score, color }) {
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 6,
      fontFamily: "Space Mono, monospace",
    }}>
      <span style={{ width: 8, height: 8, borderRadius: 4, background: color || "#666" }} />
      {score ?? "–"}
    </span>
  );
}
