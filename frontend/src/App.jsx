import React, { useState } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Header from "./components/Header/Header";
import Home from "./pages/Home";
import Country from "./pages/Country";
import Topic from "./pages/Topic";
import Explore from "./pages/Explore";
import QuietStories from "./pages/QuietStories";
import { useMediaQuery } from "./hooks/useMediaQuery";
import MobileMapView from "./components/Map/MobileMapView";
import LiveFeed from "./components/Feed/LiveFeed";
import AskVasuDev from "./components/Chat/AskVasuDev";
import MobileBottomSheet from "./components/Sidebar/MobileBottomSheet";
import { useVasudevStore } from "./store/vasudevStore";
import { usePulseData } from "./hooks/usePulseData";
import ErrorBoundary from "./components/Shared/ErrorBoundary";

export default function App() {
  const isMobile = useMediaQuery("(max-width: 767px)");
  return (
    <ErrorBoundary>
      <div className="app">
        <Header />
        <Routes>
          <Route path="/" element={isMobile ? <MobileApp /> : <Home />} />
          <Route path="/country/:code" element={<Country />} />
          <Route path="/topic/:code" element={<Topic />} />
          <Route path="/explore" element={<Explore />} />
          <Route path="/quiet" element={<QuietStories />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </ErrorBoundary>
  );
}

function MobileApp() {
  const [activeTab, setActiveTab] = useState("map");
  const selectedCountry = useVasudevStore((s) => s.selectedCountry);
  usePulseData();

  return (
    <>
      <main className="mobile-main">
        {activeTab === "map" && <MobileMapView />}
        {activeTab === "feed" && <LiveFeed />}
        {activeTab === "ask" && <AskVasuDev />}
      </main>

      {selectedCountry && <MobileBottomSheet />}

      <nav className="bottom-tab-bar">
        <TabButton id="map" emoji="🗺️" label="Map" active={activeTab} onSelect={setActiveTab} />
        <TabButton id="feed" emoji="📰" label="Feed" active={activeTab} onSelect={setActiveTab} />
        <TabButton id="ask" emoji="💬" label="Ask" active={activeTab} onSelect={setActiveTab} />
      </nav>
    </>
  );
}

function TabButton({ id, emoji, label, active, onSelect }) {
  return (
    <button
      className={`tab-btn ${active === id ? "active" : ""}`}
      onClick={() => onSelect(id)}
    >
      <span>{emoji}</span>
      <span>{label}</span>
    </button>
  );
}
