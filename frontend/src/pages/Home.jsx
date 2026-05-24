import React from "react";
import WorldMap from "../components/Map/WorldMap";
import CountryPanel from "../components/Sidebar/CountryPanel";

export default function Home() {
  return (
    <main className="desktop-main">
      <WorldMap />
      <CountryPanel />
    </main>
  );
}
