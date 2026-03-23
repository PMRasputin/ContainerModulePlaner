import React, { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Zap, ThermometerSun, AlertTriangle, CheckCircle2, Info, TrendingDown } from "lucide-react";

// ── U-value physics ─────────────────────────────────────────────────────────
// U = 1 / Σ(R)   where R = d/λ  (thickness / thermal conductivity)
// External surface resistance Rse = 0.04, internal Rsi = 0.13 (m²K/W, DIN 4108)

const RSI = 0.13;  // internal surface resistance
const RSE = 0.04;  // external surface resistance

// Thermal resistance of each wall layer (R = d / λ)  [m²K/W]
const WALL_LAYER = {
  standard_stahl:  { d: 0.002, lambda: 50,   label: "Stahlblech 2 mm" },
  sandwich_panel:  { d: 0.08,  lambda: 0.038, label: "Sandwichpaneel 80 mm" }, // PIR core
  holzverkleidung: { d: 0.02,  lambda: 0.13,  label: "Holzverkleidung 20 mm" },
  gipskarton:      { d: 0.0125,lambda: 0.21,  label: "Gipskarton 12,5 mm" },
};

// Always present: steel shell base (corrugated 2mm) – already added above as standard_stahl.
// For non-steel walls we still have the outer steel shell:
const STEEL_SHELL = { d: 0.002, lambda: 50 }; // R ≈ 0.00004 (negligible but physically correct)

// Insulation thermal resistance
const INSUL_LAYER = {
  keine:                 { d: 0,     lambda: 1,     label: null },
  standard_mineralwolle: { d: 0.06,  lambda: 0.035, label: "Mineralwolle 60 mm" },
  premium_pu_schaum:     { d: 0.08,  lambda: 0.024, label: "PU-Schaum 80 mm" },
  oeko_hanf:             { d: 0.10,  lambda: 0.040, label: "Hanfdämmung 100 mm" },
};

function calcUvalue(wallKey, insulKey) {
  const wall  = WALL_LAYER[wallKey]  || WALL_LAYER.standard_stahl;
  const insul = INSUL_LAYER[insulKey] || INSUL_LAYER.keine;

  let totalR = RSI + RSE;
  // outer steel shell (always present)
  if (wallKey !== "standard_stahl") {
    totalR += STEEL_SHELL.d / STEEL_SHELL.lambda;
  }
  totalR += wall.d / wall.lambda;
  if (insul.d > 0) {
    totalR += insul.d / insul.lambda;
  }
  // inner lining (assumed: 12.5mm gypsum board for all non-stahl)
  if (wallKey !== "standard_stahl") {
    totalR += 0.0125 / 0.21;
  }
  return 1 / totalR;
}

// ── EnEV / GEG 2023 limit values (W/m²K) ─────────────────────────────────────
// Ref: GEG §18 Tabelle, Außenwand Neubau
const ENEV_LIMITS = {
  wohnen:  { wall: 0.24, label: "GEG §18 Wohngebäude",   strict: true  },
  buero:   { wall: 0.28, label: "GEG §18 Nichtwohngebäude", strict: true },
  sanitaer:{ wall: 0.28, label: "GEG §18 Nichtwohngebäude", strict: true },
  technik: { wall: 0.35, label: "keine Heizpflicht",      strict: false },
  lager:   { wall: 0.50, label: "keine Heizpflicht",      strict: false },
};

// ── Rating ────────────────────────────────────────────────────────────────────
function getEfficiencyClass(u) {
  if (u <= 0.15) return { cls: "A+", color: "#10b981", label: "Hervorragend" };
  if (u <= 0.24) return { cls: "A",  color: "#34d399", label: "Sehr gut" };
  if (u <= 0.35) return { cls: "B",  color: "#86efac", label: "Gut" };
  if (u <= 0.50) return { cls: "C",  color: "#fde047", label: "Mittel" };
  if (u <= 0.80) return { cls: "D",  color: "#fb923c", label: "Ausreichend" };
  return                { cls: "E",  color: "#f87171", label: "Mangelhaft" };
}

// ── Recommendations by usage ──────────────────────────────────────────────────
function getRecommendations(u, usage, insulation, wallMat) {
  const limit = ENEV_LIMITS[usage] || ENEV_LIMITS.buero;
  const conforms = u <= limit.wall;
  const recs = [];

  if (!conforms) {
    recs.push({
      type: "error",
      text: `U-Wert ${u.toFixed(2)} W/m²K überschreitet den ${limit.label}-Grenzwert von ${limit.wall} W/m²K.`,
    });
  }

  if (usage === "wohnen" || usage === "buero" || usage === "sanitaer") {
    if (insulation === "keine") {
      recs.push({ type: "warn", text: "Für beheizte Nutzung ist eine Dämmung gesetzlich vorgeschrieben (GEG §18)." });
    }
    if (insulation === "standard_mineralwolle" && (usage === "wohnen")) {
      recs.push({ type: "info", text: "Für Wohnnutzung empfehlen wir PU-Schaum oder Hanfdämmung für sicheres GEG-Niveau." });
    }
    if (wallMat === "standard_stahl" && usage === "wohnen") {
      recs.push({ type: "info", text: "Stahlwand allein erzeugt Kältebrücken. Sandwich-Paneel oder Innenverkleidung empfohlen." });
    }
  }

  if (usage === "lager" || usage === "technik") {
    if (insulation !== "keine") {
      recs.push({ type: "ok", text: "Für Lager/Technik ist Dämmung kein gesetzliches Muss – erhöht aber den Kondensationsschutz." });
    } else {
      recs.push({ type: "ok", text: "Lager- und Technikmodule sind von der GEG-Dämmungspflicht befreit." });
    }
  }

  if (conforms && limit.strict) {
    recs.push({ type: "ok", text: `GEG-konform ✓ – U-Wert erfüllt den Grenzwert von ${limit.wall} W/m²K.` });
  }

  if (u <= 0.20 && limit.strict) {
    recs.push({ type: "ok", text: "KfW-55-Förderfähigkeit möglich – U-Wert liegt unter 0,20 W/m²K." });
  }

  return { conforms, limit, recs };
}

// ── Sub-components ────────────────────────────────────────────────────────────
function UGauge({ u }) {
  const cls = getEfficiencyClass(u);
  // bar: 0 W = full green, 1.5+ W = red, clamp to 100%
  const pct = Math.min(100, (u / 1.5) * 100);
  const gradient = u <= 0.35 ? "from-emerald-500 to-green-400" :
                   u <= 0.60 ? "from-yellow-400 to-amber-400" :
                               "from-orange-500 to-red-500";
  return (
    <div className="flex items-center gap-3">
      {/* Class badge */}
      <div className="flex flex-col items-center justify-center w-10 h-10 rounded-lg shrink-0"
        style={{ background: cls.color + "22", border: `1.5px solid ${cls.color}55` }}>
        <span className="text-sm font-black leading-none" style={{ color: cls.color }}>{cls.cls}</span>
      </div>
      {/* Bar + value */}
      <div className="flex-1">
        <div className="flex items-baseline justify-between mb-1">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider">U-Wert Außenwand</span>
          <span className="text-sm font-black font-mono" style={{ color: cls.color }}>{u.toFixed(2)}</span>
        </div>
        <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
          <div className={`h-full rounded-full bg-gradient-to-r ${gradient} transition-all duration-500`}
            style={{ width: `${pct}%` }} />
        </div>
        <div className="flex justify-between mt-0.5">
          <span className="text-[9px] text-slate-600">0 W/m²K</span>
          <span className="text-[9px] text-slate-600">1,5 W/m²K</span>
        </div>
      </div>
      <span className="text-[10px] text-slate-500 shrink-0">W/m²K</span>
    </div>
  );
}

function RecItem({ rec }) {
  const map = {
    error: { icon: AlertTriangle, color: "text-red-400",    bg: "bg-red-500/10 border-red-500/20" },
    warn:  { icon: AlertTriangle, color: "text-amber-400",  bg: "bg-amber-500/10 border-amber-500/20" },
    info:  { icon: Info,          color: "text-sky-400",    bg: "bg-sky-500/10 border-sky-500/20" },
    ok:    { icon: CheckCircle2,  color: "text-emerald-400",bg: "bg-emerald-500/10 border-emerald-500/20" },
  };
  const { icon: Icon, color, bg } = map[rec.type] || map.info;
  return (
    <div className={`flex gap-2 items-start rounded-lg px-2.5 py-2 border text-[11px] ${bg}`}>
      <Icon className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${color}`} />
      <span className="text-slate-300 leading-relaxed">{rec.text}</span>
    </div>
  );
}

// ── Layer table ───────────────────────────────────────────────────────────────
function LayerTable({ wallKey, insulKey }) {
  const wall  = WALL_LAYER[wallKey]  || WALL_LAYER.standard_stahl;
  const insul = INSUL_LAYER[insulKey] || INSUL_LAYER.keine;
  const rows = [];
  rows.push({ name: "Außen Oberflächenwiderstand", d: "—", r: RSE.toFixed(3) });
  if (wallKey !== "standard_stahl") {
    rows.push({ name: "Stahlblechschale 2 mm", d: "2", r: (STEEL_SHELL.d / STEEL_SHELL.lambda).toFixed(4) });
  }
  rows.push({ name: wall.label, d: (wall.d * 1000).toFixed(0), r: (wall.d / wall.lambda).toFixed(3) });
  if (insul.d > 0 && insul.label) {
    rows.push({ name: insul.label, d: (insul.d * 1000).toFixed(0), r: (insul.d / insul.lambda).toFixed(3) });
  }
  if (wallKey !== "standard_stahl") {
    rows.push({ name: "Innenverkleidung GK 12,5 mm", d: "12,5", r: (0.0125 / 0.21).toFixed(3) });
  }
  rows.push({ name: "Innen Oberflächenwiderstand", d: "—", r: RSI.toFixed(3) });
  return (
    <table className="w-full text-[10px] mt-2">
      <thead>
        <tr className="border-b border-slate-700/60">
          <th className="text-left text-slate-600 font-semibold pb-1 pr-2">Schicht</th>
          <th className="text-right text-slate-600 font-semibold pb-1 pr-2">d (mm)</th>
          <th className="text-right text-slate-600 font-semibold pb-1">R (m²K/W)</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className="border-b border-slate-800/40">
            <td className="py-1 pr-2 text-slate-400">{r.name}</td>
            <td className="py-1 pr-2 text-right font-mono text-slate-500">{r.d}</td>
            <td className="py-1 text-right font-mono text-slate-400">{r.r}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// ══ Main export ════════════════════════════════════════════════════════════════
const USAGE_LABELS = {
  buero: "Büro", lager: "Lager", wohnen: "Wohnen", sanitaer: "Sanitär", technik: "Technik",
};

export default function EnergyEfficiencyPanel({ config }) {
  const [expanded, setExpanded] = useState(false);
  const [showLayers, setShowLayers] = useState(false);

  const u = useMemo(
    () => calcUvalue(config.wall_material, config.insulation),
    [config.wall_material, config.insulation]
  );

  const { conforms, limit, recs } = useMemo(
    () => getRecommendations(u, config.usage_type, config.insulation, config.wall_material),
    [u, config.usage_type, config.insulation, config.wall_material]
  );

  const cls = getEfficiencyClass(u);
  const statusColor = conforms ? "#34d399" : "#f87171";

  return (
    <div className="border border-slate-700/50 rounded-xl overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setExpanded(v => !v)}
        className="w-full flex items-center justify-between px-3.5 py-2.5 bg-slate-900/80 hover:bg-slate-800/60 transition-colors"
      >
        <div className="flex items-center gap-2">
          <ThermometerSun className="w-4 h-4 text-emerald-400" />
          <span className="text-xs font-semibold text-slate-300">Energieeffizienz &amp; U-Wert</span>
          <span
            className="text-[10px] px-1.5 py-0.5 rounded font-semibold"
            style={{ background: statusColor + "22", color: statusColor }}
          >
            {cls.cls} · {u.toFixed(2)} W/m²K
          </span>
        </div>
        <div className="flex items-center gap-2">
          {!conforms && limit.strict && (
            <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
          )}
          {expanded ? <ChevronUp className="w-3.5 h-3.5 text-slate-500" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-500" />}
        </div>
      </button>

      {expanded && (
        <div className="bg-slate-900/60 px-3.5 py-3 space-y-3">
          {/* U-value gauge */}
          <UGauge u={u} />

          {/* EnEV limit reference */}
          <div className="flex items-center justify-between text-[10px] px-1">
            <span className="text-slate-500">
              Grenzwert <span className="text-slate-400 font-medium">{limit.label}</span>
            </span>
            <span className="font-mono text-slate-400">
              ≤ {limit.wall.toFixed(2)} W/m²K
              {conforms
                ? <span className="text-emerald-400 ml-1">✓ erfüllt</span>
                : <span className="text-red-400 ml-1">✗ nicht erfüllt</span>
              }
            </span>
          </div>

          {/* Divider */}
          <div className="border-t border-slate-800/60" />

          {/* Recommendations */}
          <div className="space-y-1.5">
            <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">
              Empfehlungen für Nutzung: {USAGE_LABELS[config.usage_type] || config.usage_type}
            </p>
            {recs.map((r, i) => <RecItem key={i} rec={r} />)}
          </div>

          {/* Layer breakdown toggle */}
          <button
            onClick={() => setShowLayers(v => !v)}
            className="flex items-center gap-1.5 text-[10px] text-slate-500 hover:text-slate-300 transition-colors mt-1"
          >
            <TrendingDown className="w-3 h-3" />
            {showLayers ? "Schichtaufbau ausblenden" : "Schichtaufbau anzeigen"}
          </button>

          {showLayers && (
            <div className="bg-slate-800/30 rounded-lg px-3 py-2">
              <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider mb-1">Wandaufbau</p>
              <LayerTable wallKey={config.wall_material} insulKey={config.insulation} />
              <p className="text-[10px] text-slate-600 mt-2">
                Berechnung nach DIN 4108 / ISO 6946 (stationär, eindimensional)
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}