import { useEffect, useState } from "react";

const WORLD_GEO_URL =
  "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_110m_admin_0_countries.geojson";

let cachedGeo = null;
let cachedPromise = null;

/** Fetch the Natural Earth 110m country polygons once, cache module-wide. */
export function useWorldGeo() {
  const [geo, setGeo] = useState(cachedGeo);

  useEffect(() => {
    if (cachedGeo) {
      setGeo(cachedGeo);
      return;
    }
    if (!cachedPromise) {
      cachedPromise = fetch(WORLD_GEO_URL)
        .then((r) => r.json())
        .then((data) => {
          cachedGeo = data;
          return data;
        });
    }
    let cancelled = false;
    cachedPromise.then((data) => {
      if (!cancelled) setGeo(data);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return geo;
}

/** Natural Earth's ISO_A2 is "-99" for some entries; ISO_A2_EH is the corrected variant. */
export function featureCountryCode(feature) {
  const p = feature?.properties || {};
  const code =
    (p.ISO_A2_EH && p.ISO_A2_EH !== "-99" && p.ISO_A2_EH) ||
    (p.ISO_A2 && p.ISO_A2 !== "-99" && p.ISO_A2) ||
    ISO3_TO_ISO2[p.ISO_A3_EH] ||
    ISO3_TO_ISO2[p.ISO_A3] ||
    null;
  return code ? code.toUpperCase() : null;
}

export function featureCountryName(feature) {
  const p = feature?.properties || {};
  return p.NAME_LONG || p.NAME || p.ADMIN || "Unknown";
}

// Fallback ISO_A3 -> ISO_A2 for the handful of NE entries where A2 is "-99"
const ISO3_TO_ISO2 = {
  FRA: "FR", NOR: "NO", KOS: "XK", CYN: "CY", SOL: "SO", SDS: "SS",
  SAH: "EH", PSX: "PS", IND: "IN", USA: "US", GBR: "GB", DEU: "DE",
  CHN: "CN", RUS: "RU", BRA: "BR", JPN: "JP", CAN: "CA", AUS: "AU",
  ZAF: "ZA", MEX: "MX", ARG: "AR", EGY: "EG", TUR: "TR", IRN: "IR",
  IRQ: "IQ", SAU: "SA", ESP: "ES", ITA: "IT", PRT: "PT", POL: "PL",
  UKR: "UA", PAK: "PK", BGD: "BD", IDN: "ID", VNM: "VN", THA: "TH",
  PHL: "PH", MYS: "MY", SGP: "SG", KOR: "KR", PRK: "KP", TWN: "TW",
  AFG: "AF", LBY: "LY", DZA: "DZ", MAR: "MA", TUN: "TN", SDN: "SD",
  NGA: "NG", ETH: "ET", KEN: "KE", UGA: "UG", TZA: "TZ", COD: "CD",
  AGO: "AO", VEN: "VE", COL: "CO", CHL: "CL", PER: "PE", BOL: "BO",
  ECU: "EC", PRY: "PY", URY: "UY", CUB: "CU", DOM: "DO", HTI: "HT",
  GTM: "GT", HND: "HN", NIC: "NI", CRI: "CR", PAN: "PA", SLV: "SV",
  JAM: "JM", TTO: "TT", FIN: "FI", SWE: "SE", DNK: "DK", ISL: "IS",
  IRL: "IE", NLD: "NL", BEL: "BE", CHE: "CH", AUT: "AT", CZE: "CZ",
  SVK: "SK", HUN: "HU", ROU: "RO", BGR: "BG", GRC: "GR", ALB: "AL",
  MKD: "MK", SRB: "RS", BIH: "BA", HRV: "HR", SVN: "SI", MNE: "ME",
  EST: "EE", LVA: "LV", LTU: "LT", BLR: "BY", MDA: "MD", GEO: "GE",
  ARM: "AM", AZE: "AZ", KAZ: "KZ", UZB: "UZ", TKM: "TM", KGZ: "KG",
  TJK: "TJ", MNG: "MN", MMR: "MM", KHM: "KH", LAO: "LA", NPL: "NP",
  BTN: "BT", LKA: "LK", LBN: "LB", SYR: "SY", JOR: "JO", ISR: "IL",
  YEM: "YE", OMN: "OM", ARE: "AE", QAT: "QA", KWT: "KW", BHR: "BH",
  NZL: "NZ", PNG: "PG", FJI: "FJ", TLS: "TL", BRN: "BN", LBR: "LR",
  SLE: "SL", GIN: "GN", CIV: "CI", GHA: "GH", TGO: "TG", BEN: "BJ",
  BFA: "BF", NER: "NE", MLI: "ML", MRT: "MR", SEN: "SN", GMB: "GM",
  GNB: "GW", CMR: "CM", CAF: "CF", TCD: "TD", GAB: "GA", COG: "CG",
  RWA: "RW", BDI: "BI", ZMB: "ZM", ZWE: "ZW", MOZ: "MZ", MWI: "MW",
  MDG: "MG", NAM: "NA", BWA: "BW", LSO: "LS", SWZ: "SZ", ERI: "ER",
  DJI: "DJ", GUY: "GY", SUR: "SR", LUX: "LU", MLT: "MT", CYP: "CY",
};
