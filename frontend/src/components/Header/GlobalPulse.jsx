import React from "react";
import { useVasudevStore } from "../../store/vasudevStore";
import { pulseColor, pulseLabel } from "../../utils/colorScale";

export default function GlobalPulse() {
  const score = useVasudevStore((s) => s.globalPulse);
  const color = pulseColor(score);
  return (
    <span className="global-pulse-pill" style={{ borderColor: color }}>
      🌍 Global Pulse <strong className="font-mono">{score ?? "–"}</strong>
      <span style={{ color, fontSize: 11 }}>{pulseLabel(score)}</span>
    </span>
  );
}
