import React, { useMemo, useState } from "react";
import {
  ChevronDown, ChevronUp, Flame, MapPin, Lightbulb, TrendingDown, Zap, Thermometer,
} from "lucide-react";

// ── Klimazonen (Heizgradtage HGT nach DIN EN ISO 15927) ──────────────────────
const KLIMAZONEN = [
  { id: "suedlich",    label: "Südlich (München, Wien)",   hgt: 3200,  icon: "🌤" },
  { id: "gemaeßigt",  label: "Gemäßigt (Frankfurt, Köln)", hgt: 3800,  icon: "🌥" },
  { id: "nordlich",   label: "Nördlich (Hamburg, Berlin)", hgt: 4200,  icon: "🌦" },
  { id: "kuestennahe",label: "Küstennah (Kiel, Bremen)",   hgt: 4500,  icon: "💨" },
  { id: "alpin",      label: "Alpin / Hochlage",           hgt: 5800,  icon: "🏔" },
];

// ── U-Wert Außenwand ──────────────────────────────────────────────────────────
const RSI = 0.13, RSE = 0.04;
const WALL_LAYER = {
  standard_stahl:  { d: 0.002,  lambda: 50 },
  sandwich_panel:  { d: 0.08,   lambda: 0.038 },
  holzverkleidung: { d: 0.02,   lambda: 0.13 },
  gipskarton:      { d: 0.0125, lambda: 0.21 },
};
const INSUL_LAYER = {
  keine:                 { d: 0,    lambda: 1 },
  standard_mineralwolle: { d: 0.06, lambda: 0.035 },
  premium_pu_schaum:     { d: 0.08, lambda: 0.024 },
  oeko_hanf:             { d: 0.10, lambda: 0.040 },
};

function calcUwall(wallKey, insulKey) {
  const wall  = WALL_LAYER[wallKey]  || WALL_LAYER.standard_stahl;
  const insul = INSUL_LAYER[insulKey] || INSUL_LAYER.keine;
  let R = RSI + RSE;
  if (wallKey !== "standard_stahl") R += 0.002 / 50; // steel shell
  R += wall.d / wall.lambda;
  if (insul.d > 0) R += insul.d / insul.lambda;
  if (wallKey !== "standard_stahl") R += 0.0125 / 0.21;
  return 1 / R;
}

// ── U-Wert Fenster nach Typ ───────────────────────────────────────────────────
const WINDOW_U = {
  klein:      { u: 1.1, label: "Kleines Fenster (2-fach-ISO)" },
  standard:   { u: 1.1, label: "Standardfenster (2-fach-ISO)" },
  breit:      { u: 1.1, label: "Breites Fenster (2-fach-ISO)" },
  band:       { u: 0.9, label: "Fensterband (3-fach-ISO)" },
  bodentief:  { u: 0.8, label: "Bodentiefes Fenster (3-fach ISO)" },
  // fallback
  _default:   { u: 1.1, label: "Standardfenster" },
};

// ── Containerdimensionen ──────────────────────────────────────────────────────
const DIMS = {
  "10ft": { l: 2.99, w: 2.44, h: 2.59 },
  "20ft": { l: 6.06, w: 2.44, h: 2.59 },
  "40ft": { l: 12.19, w: 2.44, h: 2.59 },
  sonder: null,
};

function getDims(config) {
  if (config.container_size === "sonder" && config.custom_length && config.custom_width) {
    return { l: +config.custom_length, w: +config.custom_width, h: 2.59 };
  }
  return DIMS[config.container_size] || DIMS["20ft"];
}

// ── Heizlastberechnung nach vereinfachter EN 12831 ───────────────────────────
// Q_H = U × A × ΔT  (Transmissionswärmeverlust)
// Jahreswärmebedarf Q_a = Q_H_norm × HGT × 24 / 1000  [kWh/a]
// Norm-Innentemperatur: 20°C; Norm-Außentemperatur: -12°C → ΔT_norm = 32 K
const DELTA_T_NORM = 32; // K

function calcEnergyDemand(config, klimaId, placedElements) {
  const { l, w, h } = getDims(config);
  const uWall = calcUwall(config.wall_material, config.insulation);

  // Bauteilflächen
  const aFloor  = l * w;
  const aRoof   = l * w;
  const aWallLS = 2 * l * h; // Längsseiten (oben/unten im Grundriss)
  const aWallGS = 2 * w * h; // Giebelseiten

  // Fenster- und Türflächen aus plazierten Elementen
  let aWindow = 0, aWindowUsum = 0;
  let aDoor = 0;
  placedElements.forEach(el => {
    const wM = (el.width_mm || 1000) / 1000;
    const hM = (el.height_mm || 1000) / 1000;
    const area = wM * hM;
    if (el.kind === "window") {
      const uw = (WINDOW_U[el.type] || WINDOW_U._default).u;
      aWindow += area;
      aWindowUsum += uw * area;
    } else {
      aDoor += area;
    }
  });
  // Fallback: keine platzierten Elemente → aus count
  if (placedElements.length === 0) {
    const wCnt = config.windows_count || 0;
    const dCnt = config.doors_count || 1;
    aWindow = wCnt * 1.0;          // ~1 m² pro Standardfenster
    aWindowUsum = wCnt * 1.1;      // U=1.1
    aDoor   = dCnt * 1.86;         // 0.875×2.1 m
  }

  const aWallTotal = aWallLS + aWallGS - aWindow - aDoor;
  const uWindowMean = aWindow > 0 ? aWindowUsum / aWindow : 1.1;
  const uDoor = 1.8; // Stahltür Default
  const uFloor = 0.35, uRoof = 0.35; // angenommene Standardwerte

  // Transmissionswärmeverlust [W/K]
  const HT =
    uWall   * Math.max(0, aWallTotal) +
    uWindowMean * aWindow +
    uDoor   * aDoor +
    uFloor  * aFloor +
    uRoof   * aRoof;

  // Normheizlast [W]
  const Q_norm = HT * DELTA_T_NORM;

  // Heizgradtage
  const zona = KLIMAZONEN.find(z => z.id === klimaId) || KLIMAZONEN[1];
  const HGT = zona.hgt;

  // Jahreswärmebedarf [kWh/a]
  const Q_year = (Q_norm * HGT * 24) / 1000;

  // Spezifischer Heizwärmebedarf [kWh/m²a]
  const Q_spec = Q_year / aFloor;

  // Einsparpotenzial: Vergleich mit "keine Dämmung, Standardstahl"
  const uWallBase = calcUwall("standard_stahl", "keine");
  const HT_base   = uWallBase * aWallTotal + uWindowMean * aWindow + uDoor * aDoor + uFloor * aFloor + uRoof * aRoof;
  const Q_base    = (HT_base * DELTA_T_NORM * HGT * 24) / 1000;
  const savings   = Math.max(0, Q_base - Q_year);
  const savingsPct = Q_base > 0 ? (savings / Q_base) * 100 : 0;

  // CO₂ (Gas: 0.201 kg/kWh)
  const co2 = Q_year * 0.201;
  const co2Savings = savings * 0.201;

  // Heizkosten (Erdgas ~0.10 €/kWh)
  const costYear = Q_year * 0.10;
  const costSavings = savings * 0.10;

  return {
    Q_norm, Q_year, Q_spec, savings, savingsPct,
    co2, co2Savings, costYear, costSavings,
    HT, uWall, uWindowMean, aFloor,
    aWindow, aDoor, aWallTotal,
  };
}

// ── Energieeffizienz-Label ────────────────────────────────────────────────────
function getEnergyLabel(qSpec) {
  if (qSpec < 30)  return { cls: "A+", color: "#10b981" };
  if (qSpec < 50)  return { cls: "A",  color: "#34d399" };
  if (qSpec < 75)  return { cls: "B",  color: "#86efac" };
  if (qSpec < 100) return { cls: "C",  color: "#fde047" };
  if (qSpec < 150) return { cls: "D",  color: "#fb923c" };
  return                  { cls: "E",  color: "#f87171" };
}

function fmt(n, d = 0) { return n.toLocaleString("de-DE", { maximumFractionDigits: d }); }

// ── StatRow ───────────────────────────────────────────────────────────────────
function StatRow({ label, value, unit, color }) {
  return (
    <div className="flex items-center justify-between py-1.5 border-b border-slate-800/50 last:border-0">
      <span className="text-[11px] text-slate-400">{label}</span>
      <span className="text-[11px] font-mono font-semibold" style={{ color: color || "#94a3b8" }}>
        {value} <span className="text-slate-500 font-normal">{unit}</span>
      </span>
    </div>
  );
}

// ══ Main component ════════════════════════════════════════════════════════════
export default function EnergyDemandPanel({ config, elements = [] }) {
  const [expanded, setExpanded] = useState(false);
  const [klimaId, setKlimaId] = useState("gemaeßigt");

  const result = useMemo(
    () => calcEnergyDemand(config, klimaId, elements),
    [config, klimaId, elements]
  );

  const label = getEnergyLabel(result.Q_spec);
  const zona  = KLIMAZONEN.find(z => z.id === klimaId) || KLIMAZONEN[1];

  return (
    <div className="border border-slate-700/50 rounded-xl overflow-hidden">
      {/* Header toggle */}
      <button
        onClick={() => setExpanded(v => !v)}
        className="w-full flex items-center justify-between px-3.5 py-2.5 bg-slate-900/80 hover:bg-slate-800/60 transition-colors"
      >
        <div className="flex items-center gap-2">
          <Flame className="w-4 h-4 text-orange-400" />
          <span className="text-xs font-semibold text-slate-300">Energiebedarf &amp; Einsparpotenzial</span>
          <span
            className="text-[10px] px-1.5 py-0.5 rounded font-semibold"
            style={{ background: label.color + "22", color: label.color }}
          >
            {label.cls} · {fmt(result.Q_spec, 0)} kWh/m²a
          </span>
        </div>
        {expanded
          ? <ChevronUp className="w-3.5 h-3.5 text-slate-500" />
          : <ChevronDown className="w-3.5 h-3.5 text-slate-500" />}
      </button>

      {expanded && (
        <div className="bg-slate-900/60 px-3.5 py-3 space-y-4">

          {/* Standort-Auswahl */}
          <div>
            <div className="flex items-center gap-1.5 mb-2">
              <MapPin className="w-3.5 h-3.5 text-sky-400" />
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Standort / Klimazone</span>
            </div>
            <div className="grid grid-cols-1 gap-1">
              {KLIMAZONEN.map(z => (
                <button
                  key={z.id}
                  onClick={() => setKlimaId(z.id)}
                  className={`flex items-center justify-between px-3 py-2 rounded-lg border text-[11px] transition-all ${
                    klimaId === z.id
                      ? "bg-sky-500/15 border-sky-500/40 text-sky-200"
                      : "border-slate-700/40 text-slate-400 hover:border-slate-600 hover:text-slate-300"
                  }`}
                >
                  <span>{z.icon} {z.label}</span>
                  <span className="font-mono text-slate-500">{z.hgt} HGT</span>
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-800/60" />

          {/* Energiekennzahlen */}
          <div>
            <div className="flex items-center gap-1.5 mb-2">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Jahreswärmebedarf</span>
            </div>

            {/* Label badge */}
            <div className="flex items-center gap-3 mb-3 p-3 rounded-xl"
              style={{ background: label.color + "10", border: `1px solid ${label.color}30` }}>
              <div className="flex flex-col items-center justify-center w-12 h-12 rounded-lg"
                style={{ background: label.color + "22", border: `1.5px solid ${label.color}66` }}>
                <span className="text-lg font-black" style={{ color: label.color }}>{label.cls}</span>
              </div>
              <div>
                <p className="text-xs font-bold text-white">{fmt(result.Q_spec, 0)} kWh/(m²·a)</p>
                <p className="text-[10px] text-slate-400">Gesamt: {fmt(result.Q_year, 0)} kWh/a</p>
                <p className="text-[10px] text-slate-400">Normheizlast: {fmt(result.Q_norm, 0)} W</p>
              </div>
            </div>

            <div className="bg-slate-800/30 rounded-lg px-3 py-1 mb-2">
              <StatRow label="Jahreswärmebedarf"       value={fmt(result.Q_year, 0)}  unit="kWh/a"   color="#fb923c" />
              <StatRow label="Heizkosten (Erdgas)"     value={fmt(result.costYear, 0)} unit="€/a"    color="#fde047" />
              <StatRow label="CO₂-Ausstoß (Gas)"       value={fmt(result.co2, 0)}     unit="kg/a"    color="#94a3b8" />
              <StatRow label="U-Wert Außenwand"        value={result.uWall.toFixed(2)} unit="W/m²K"  color="#38bdf8" />
              <StatRow label="U-Wert Fenster (Mittel)" value={result.uWindowMean.toFixed(2)} unit="W/m²K" color="#38bdf8" />
              <StatRow label="Fensterfläche"           value={fmt(result.aWindow, 1)} unit="m²"      />
            </div>
          </div>

          <div className="border-t border-slate-800/60" />

          {/* Einsparpotenzial */}
          <div>
            <div className="flex items-center gap-1.5 mb-2">
              <TrendingDown className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                Einsparpotenzial vs. ungedämmt
              </span>
            </div>

            {result.savingsPct > 1 ? (
              <div className="space-y-2">
                {/* Bar */}
                <div>
                  <div className="flex justify-between text-[10px] text-slate-500 mb-1">
                    <span>Einsparung</span>
                    <span className="text-emerald-400 font-semibold">{fmt(result.savingsPct, 0)} %</span>
                  </div>
                  <div className="h-2.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-green-400 transition-all duration-500"
                      style={{ width: `${Math.min(100, result.savingsPct)}%` }}
                    />
                  </div>
                </div>
                <div className="bg-emerald-500/8 border border-emerald-500/20 rounded-lg px-3 py-2 space-y-0.5">
                  <StatRow label="Energieeinsparung"  value={fmt(result.savings, 0)}      unit="kWh/a"  color="#34d399" />
                  <StatRow label="Kosteneinsparung"   value={fmt(result.costSavings, 0)}  unit="€/a"    color="#34d399" />
                  <StatRow label="CO₂-Einsparung"     value={fmt(result.co2Savings, 0)}   unit="kg/a"   color="#34d399" />
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-[11px] text-slate-500 bg-slate-800/30 rounded-lg px-3 py-2">
                <Lightbulb className="w-3.5 h-3.5 text-slate-600" />
                Aktuelle Konfiguration hat kein signifikantes Einsparpotenzial gegenüber der Basiskonfiguration.
              </div>
            )}
          </div>

          {/* Hinweise */}
          <div className="border-t border-slate-800/60 pt-2">
            <div className="flex items-start gap-2 text-[10px] text-slate-600 bg-slate-800/20 rounded-lg px-3 py-2">
              <Thermometer className="w-3 h-3 shrink-0 mt-0.5 text-slate-600" />
              <span>
                Berechnung nach EN 12831 (Heizlast) und EN ISO 15927-6 (HGT-Methode).
                Innentemperatur 20°C, Normheizlast ΔT = 32 K.
                Energieträger Erdgas: 0,10 €/kWh, 0,201 kg CO₂/kWh.
                Flächen und Fenster-U-Werte aus dem Grundriss-Editor.
              </span>
            </div>
          </div>

        </div>
      )}
    </div>
  );
}