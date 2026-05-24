import React, { useState } from "react";
import LiveFeed from "../components/Feed/LiveFeed";

export default function Explore() {
  return (
    <main style={{ maxWidth: 720, margin: "0 auto", padding: 24 }}>
      <h1 className="font-head" style={{ fontSize: 28 }}>Explore</h1>
      <p style={{ color: "#888" }}>Browse events by category.</p>
      <LiveFeed />
    </main>
  );
}
