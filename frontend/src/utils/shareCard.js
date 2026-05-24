/** Generate a shareable PNG of a country's pulse summary. */
export async function generateShareCard(country, score, label) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1080;
  const ctx = canvas.getContext("2d");

  // Background
  ctx.fillStyle = "#0a0a0f";
  ctx.fillRect(0, 0, 1080, 1080);

  // Title
  ctx.fillStyle = "#e8e8f0";
  ctx.font = "800 64px Syne, sans-serif";
  ctx.fillText("VasuDev", 80, 140);

  // Country
  ctx.font = "600 84px Inter, sans-serif";
  ctx.fillText(country, 80, 320);

  // Score
  ctx.font = "800 280px Space Mono, monospace";
  ctx.fillStyle = colorFor(score);
  ctx.fillText(String(score), 80, 640);

  ctx.font = "500 56px Inter, sans-serif";
  ctx.fillText(label, 80, 720);

  // Tagline
  ctx.fillStyle = "#666680";
  ctx.font = "400 32px Inter, sans-serif";
  ctx.fillText("Vasudhaiva Kutumbakam — The world is one family.", 80, 1000);

  return canvas.toDataURL("image/png");
}

function colorFor(score) {
  if (score <= 20) return "#22c55e";
  if (score <= 40) return "#84cc16";
  if (score <= 60) return "#eab308";
  if (score <= 80) return "#f97316";
  return "#ef4444";
}
