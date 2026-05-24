import React from "react";
import { Link } from "react-router-dom";
import GlobalPulse from "./GlobalPulse";
import BreakingTicker from "./BreakingTicker";

export default function Header() {
  return (
    <>
      <header className="header">
        <Link to="/" className="header-brand" style={{ textDecoration: "none", color: "inherit" }}>
          <span className="header-brand-logo" />
          <h1>VasuDev</h1>
        </Link>
        <GlobalPulse />
      </header>
      <BreakingTicker />
    </>
  );
}
