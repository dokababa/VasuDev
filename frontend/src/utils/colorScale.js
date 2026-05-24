/** Map pulse score (0-100) -> heatmap color. Mirrors the backend palette. */
export function pulseColor(score) {
  if (score == null) return "#2a2a3a";
  if (score <= 20) return "#22c55e";
  if (score <= 40) return "#84cc16";
  if (score <= 60) return "#eab308";
  if (score <= 80) return "#f97316";
  return "#ef4444";
}

export function pulseLabel(score) {
  if (score == null) return "Unknown";
  if (score <= 20) return "Quiet";
  if (score <= 40) return "Normal";
  if (score <= 60) return "Elevated";
  if (score <= 80) return "Significant";
  return "Critical";
}
