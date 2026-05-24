import React, { useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useVasudevStore } from "../store/vasudevStore";
import CountryPanel from "../components/Sidebar/CountryPanel";
import WorldMap from "../components/Map/WorldMap";

export default function Country() {
  const { code } = useParams();
  const navigate = useNavigate();
  const selectCountry = useVasudevStore((s) => s.selectCountry);

  useEffect(() => {
    if (!code) navigate("/");
    selectCountry({ country_code: code.toUpperCase(), country_name: code.toUpperCase() });
  }, [code, navigate, selectCountry]);

  return (
    <main className="desktop-main">
      <WorldMap />
      <CountryPanel />
    </main>
  );
}
