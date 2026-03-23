import React, { useState } from "react";
import { getWindowType, getDoorType } from "./windowDoorTypes";
import { getRalColor } from "./ralColors";

// ── Hilfskonstanten ───────────────────────────────────────────────────────────
const CONTAINER_REAL_DIMS = {
  "10ft":  { l: 2.99, w: 2.44 },
  "20ft":  { l: 6.06, w: 2.44 },
  "40ft":  { l: 12.19, w: 2.44 },
  "sonder":{ l: null, w: null },
};

const USAGE_COLORS = {
  buero:    "#6366f1",
  lager:    "#f59e0b",
  wohnen:   "#4ade80",
  sanitaer: "#38bdf8",
  technik:  "#f87171",
};

const USAGE_LABEL = {
  buero: "Büro", lager: "Lager", wohnen: "Wohnen", sanitaer: "Sanitär", technik: "Technik",
};

const FLOOR_FILL = {
  standard_sperrholz: "#292524",
  vinyl:              "#1e1b4b",
  epoxidharz:         "#042f2e",
  fliesen:            "#1e1b4b",
};

// ── Hilfsfunktionen ──────────────────────────────────────────────────────────
function getRealDims(config) {
  if (config.container_size === "sonder" && config.custom_length && config.custom_width) {
    return { l: Number(config.custom_length), w: Number(config.custom_width) };
  }
  return CONTAINER_REAL_DIMS[config.container_size] || CONTAINER_REAL_DIMS["20ft"];
}

function getScale(realL, realW, maxW = 500, maxH = 240) {
  return Math.min(maxW / realL, maxH / realW);
}

function fmtM(v) { return `${v.toFixed(2)} m`; }

// ── Main component ───────────────────────────────────────────────────────────
export default function FloorplanSketch({ config }) {
  const [showDims, setShowDims] = useState(true);
  const [showLabels, setShowLabels] = useState(true);

  const realDims = getRealDims(config);
  const { l: realL, w: realW } = realDims;

  const PADDING = 52;
  const SVG_W = 580;
  const SVG_H = 340;
  const maxDrawW = SVG_W - PADDING * 2;
  const maxDrawH = SVG_H - PADDING * 2;

  const scale = getScale(realL, realW, maxDrawW, maxDrawH);
  const drawL = realL * scale;
  const drawW = realW * scale;

  const ox = (SVG_W - drawL) / 2;
  const oy = (SVG_H - drawW) / 2;

  const wallT = Math.max(5, scale * 0.12);
  const innerL = drawL - wallT * 2;
  const innerW = drawW - wallT * 2;

  const usageColor   = USAGE_COLORS[config.usage_type] || "#64748b";
  const floorFill    = FLOOR_FILL[config.floor_material] || "#1e293b";
  const ralColor     = getRalColor(config.exterior_color);
  const wallColor    = ralColor.hex || "#475569";
  // Slightly darker shade for inner wall face
  const wallColorDark = wallColor;

  // ── Door & window sizes from type definitions ────────────────────────────────
  const doorTypeDef   = getDoorType(config.door_type);
  const windowTypeDef = getWindowType(config.window_type);

  const doorRealM  = doorTypeDef.width_mm / 1000;
  const doorSvgW   = Math.min(doorRealM * scale, innerL * 0.3);

  const windowRealM = windowTypeDef.width_mm / 1000;
  const windowSvgW  = Math.min(windowRealM * scale, innerL * 0.35);

  // ── Inner walls ──────────────────────────────────────────────────────────────
  const innerWallCount = Math.min(config.inner_walls_count || 0, 6);
  const partitionXs = [];   // x-positions of partition walls
  if (innerWallCount > 0) {
    const spacing = innerL / (innerWallCount + 1);
    for (let i = 0; i < innerWallCount; i++) {
      partitionXs.push(ox + wallT + spacing * (i + 1));
    }
  }

  const partitions = partitionXs.map((px, i) => {
    // Door gap in partition: use door width from config
    const gapH = doorSvgW;
    const gapY = oy + wallT + (innerW - gapH) / 2;
    return (
      <g key={`iw-${i}`}>
        <rect x={px - wallT / 2} y={oy + wallT} width={wallT} height={gapY - oy - wallT} fill="#334155" />
        {/* swing arc for internal door */}
        <path
          d={`M${px - wallT / 2},${gapY} A${gapH},${gapH} 0 0,0 ${px - wallT / 2 + gapH},${gapY + gapH}`}
          fill="none" stroke="#f59e0b" strokeWidth={1} strokeDasharray="3 2" opacity={0.6}
        />
        <line x1={px - wallT / 2} y1={gapY} x2={px - wallT / 2} y2={gapY + gapH} stroke="#f59e0b" strokeWidth={1.5} />
        <rect x={px - wallT / 2} y={gapY + gapH} width={wallT} height={oy + drawW - wallT - gapY - gapH} fill="#334155" />
      </g>
    );
  });

  // ── Zone x-boundaries ────────────────────────────────────────────────────────
  const allXPositions = [
    ox + wallT,
    ...partitionXs,
    ox + wallT + innerL,
  ];

  // ── Zone areas (m²) ─────────────────────────────────────────────────────────
  const zoneAreas = allXPositions.slice(0, -1).map((zx, i) => {
    const zoneRealL = (allXPositions[i + 1] - zx) / scale;
    const zoneRealW = innerW / scale;
    return zoneRealL * zoneRealW;
  });

  // ── Zone overlays ────────────────────────────────────────────────────────────
  const zones = allXPositions.slice(0, -1).map((zx, i) => (
    <rect key={`zone-${i}`} x={zx} y={oy + wallT}
      width={allXPositions[i + 1] - zx} height={innerW}
      fill={usageColor} fillOpacity={0.07}
    />
  ));

  // ── Windows ──────────────────────────────────────────────────────────────────
  const windowCount = Math.min(config.windows_count || 0, 10);
  const windowElements = [];
  const isFloorToFloor = config.window_type === "bodentief";
  if (windowCount > 0) {
    const wSpacing = innerL / (windowCount + 1);
    for (let i = 0; i < windowCount; i++) {
      const wx = ox + wallT + wSpacing * (i + 1) - windowSvgW / 2;
      const isBand = config.window_type === "band";
      windowElements.push(
        <g key={`win-${i}`}>
          {/* opening in wall */}
          <rect x={wx} y={oy} width={windowSvgW} height={wallT} fill="#0f172a" />
          {/* glass pane */}
          <rect x={wx} y={oy} width={windowSvgW} height={wallT} fill="#7dd3fc" opacity={0.5} />
          {/* center cross */}
          <line x1={wx + windowSvgW / 2} y1={oy} x2={wx + windowSvgW / 2} y2={oy + wallT} stroke="#38bdf8" strokeWidth={0.8} />
          {isBand && <line x1={wx} y1={oy + wallT / 2} x2={wx + windowSvgW} y2={oy + wallT / 2} stroke="#38bdf8" strokeWidth={0.6} />}
          {/* width dim */}
          {showDims && (
            <text x={wx + windowSvgW / 2} y={oy - 3} textAnchor="middle" fontSize="7" fill="#7dd3fc" fontFamily="monospace" opacity={0.8}>
              {windowTypeDef.width_mm}
            </text>
          )}
        </g>
      );
    }
  }

  // ── Exterior Doors (bottom wall) ─────────────────────────────────────────────
  const doorCount = Math.min(config.doors_count || 1, 6);
  const doorElements = [];
  if (doorCount > 0) {
    const dSpacing = innerL / (doorCount + 1);
    for (let i = 0; i < doorCount; i++) {
      const dx = ox + wallT + dSpacing * (i + 1) - doorSvgW / 2;
      const dy = oy + drawW - wallT;
      doorElements.push(
        <g key={`door-${i}`}>
          {/* opening – clear the wall */}
          <rect x={dx} y={dy} width={doorSvgW} height={wallT} fill={floorFill || "#0f172a"} />
          {/* door leaf */}
          <line x1={dx} y1={dy} x2={dx + doorSvgW} y2={dy} stroke="#f59e0b" strokeWidth={2.5} />
          {/* swing arc */}
          <path
            d={`M${dx},${dy} A${doorSvgW},${doorSvgW} 0 0,1 ${dx},${dy + doorSvgW}`}
            fill="none" stroke="#f59e0b" strokeWidth={1.2} strokeDasharray="3 2" opacity={0.8}
          />
          {/* door width dim annotation */}
          {showDims && (
            <g>
              <line x1={dx} y1={dy + wallT + 8} x2={dx + doorSvgW} y2={dy + wallT + 8} stroke="#f59e0b" strokeWidth={0.8} strokeOpacity={0.7} />
              <text x={dx + doorSvgW / 2} y={dy + wallT + 17} textAnchor="middle" fontSize="7.5" fill="#fbbf24" fontFamily="monospace">
                {doorTypeDef.width_mm} mm
              </text>
            </g>
          )}
        </g>
      );
    }
  }

  // ── Icon badges ───────────────────────────────────────────────────────────────
  const badges = [];
  if (config.has_electrics)       badges.push("⚡");
  if (config.has_climate)         badges.push("❄️");
  if (config.has_plumbing)        badges.push("🚿");
  if (config.has_fire_protection) badges.push("🧯");
  if (config.has_alarm)           badges.push("🔔");
  if (config.has_solar)           badges.push("☀️");

  // ── Zone labels + area ────────────────────────────────────────────────────────
  const zoneLabelElements = showLabels ? allXPositions.slice(0, -1).map((zx, i) => {
    const zw = allXPositions[i + 1] - zx;
    const cx = zx + zw / 2;
    const cy = oy + wallT + innerW / 2;
    const area = zoneAreas[i];
    const roomLabel = innerWallCount === 0
      ? USAGE_LABEL[config.usage_type]
      : i === 0
        ? (config.usage_type === "sanitaer" ? "Sanitär" : config.usage_type === "buero" ? "Büro" : "Raum 1")
        : `Raum ${i + 1}`;
    const fontSize = Math.min(11, zw * 0.15);
    return (
      <g key={`lbl-${i}`}>
        <text x={cx} y={cy - 7} textAnchor="middle" dominantBaseline="middle"
          fontSize={fontSize} fill={usageColor} fillOpacity={0.9} fontWeight="600" fontFamily="sans-serif"
        >
          {roomLabel}
        </text>
        <text x={cx} y={cy + 8} textAnchor="middle" dominantBaseline="middle"
          fontSize={Math.max(7, fontSize * 0.85)} fill={usageColor} fillOpacity={0.65} fontFamily="monospace"
        >
          {area.toFixed(1)} m²
        </text>
      </g>
    );
  }) : [];

  // ── Dimension lines ───────────────────────────────────────────────────────────
  const dimOffset = 14;
  const dimElements = showDims ? (
    <g>
      {/* Length (bottom) */}
      <line x1={ox} y1={oy + drawW + dimOffset} x2={ox + drawL} y2={oy + drawW + dimOffset}
        stroke="#64748b" strokeWidth={1} markerEnd="url(#arrow)" markerStart="url(#arrowRev)" />
      <text x={ox + drawL / 2} y={oy + drawW + dimOffset + 11} textAnchor="middle" fontSize="9" fill="#94a3b8" fontFamily="monospace">
        {fmtM(realL)}
      </text>
      {/* Width (left) */}
      <line x1={ox - dimOffset} y1={oy} x2={ox - dimOffset} y2={oy + drawW} stroke="#64748b" strokeWidth={1} />
      <text x={ox - dimOffset - 4} y={oy + drawW / 2} textAnchor="middle" fontSize="9" fill="#94a3b8" fontFamily="monospace"
        transform={`rotate(-90, ${ox - dimOffset - 4}, ${oy + drawW / 2})`}>
        {fmtM(realW)}
      </text>
      {/* Partition width dims (top) */}
      {allXPositions.slice(0, -1).map((zx, i) => {
        const zw = allXPositions[i + 1] - zx;
        const zoneRealL = (zw / scale).toFixed(2);
        return (
          <text key={`pdim-${i}`} x={zx + zw / 2} y={oy - 6}
            textAnchor="middle" fontSize="8" fill="#64748b" fontFamily="monospace">
            {zoneRealL}m
          </text>
        );
      })}
    </g>
  ) : null;

  return (
    <div className="w-full bg-slate-900/50 rounded-2xl border border-slate-700/50 p-4 backdrop-blur-sm">
      {/* Toolbar */}
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Grundriss</span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowDims((v) => !v)}
            className={`text-[10px] px-2 py-0.5 rounded border transition-colors font-medium ${showDims ? "bg-amber-400/15 text-amber-300 border-amber-500/30" : "text-slate-500 border-slate-700 hover:text-slate-300"}`}
          >
            Maße
          </button>
          <button
            onClick={() => setShowLabels((v) => !v)}
            className={`text-[10px] px-2 py-0.5 rounded border transition-colors font-medium ${showLabels ? "bg-indigo-400/15 text-indigo-300 border-indigo-500/30" : "text-slate-500 border-slate-700 hover:text-slate-300"}`}
          >
            Beschriftung
          </button>
          <span className="text-[10px] text-slate-500 font-mono">{config.container_size?.toUpperCase()}</span>
        </div>
      </div>

      <svg viewBox={`0 0 ${SVG_W} ${SVG_H}`} className="w-full">
        <defs>
          <marker id="arrow" markerWidth="6" markerHeight="6" refX="6" refY="3" orient="auto">
            <path d="M0,0 L0,6 L6,3 z" fill="#64748b" />
          </marker>
          <marker id="arrowRev" markerWidth="6" markerHeight="6" refX="0" refY="3" orient="auto">
            <path d="M6,0 L6,6 L0,3 z" fill="#64748b" />
          </marker>
          <pattern id="floorPattern" patternUnits="userSpaceOnUse" width="20" height="20">
            {config.floor_material === "fliesen" ? (
              <>
                <rect width="20" height="20" fill={floorFill} />
                <path d="M0,10 H20 M10,0 V20" stroke="#334155" strokeWidth="0.5" opacity="0.4" />
              </>
            ) : config.floor_material === "vinyl" ? (
              <>
                <rect width="20" height="20" fill={floorFill} />
                <path d="M0,10 H20" stroke="#312e81" strokeWidth="0.8" opacity="0.5" />
              </>
            ) : (
              <rect width="20" height="20" fill={floorFill} />
            )}
          </pattern>
        </defs>

        {/* Floor fill */}
        <rect x={ox + wallT} y={oy + wallT} width={innerL} height={innerW} fill="url(#floorPattern)" />

        {/* Zone overlays */}
        {zones}

        {/* Outer walls — RAL color */}
        <rect x={ox} y={oy} width={drawL} height={wallT} fill={wallColor} />
        <rect x={ox} y={oy + drawW - wallT} width={drawL} height={wallT} fill={wallColor} />
        <rect x={ox} y={oy} width={wallT} height={drawW} fill={wallColor} />
        <rect x={ox + drawL - wallT} y={oy} width={wallT} height={drawW} fill={wallColor} />

        {/* Outer border accent */}
        <rect x={ox} y={oy} width={drawL} height={drawW} rx={2} fill="none" stroke={usageColor} strokeWidth={1.5} opacity={0.5} />

        {/* RAL color label */}
        <text x={ox + drawL / 2} y={oy + drawW + (showDims ? 52 : 20)} textAnchor="middle" fontSize="8" fill={wallColor} fontFamily="monospace" opacity={0.9}>
          {ralColor.label}
        </text>

        {/* Inner partitions */}
        {partitions}

        {/* Windows */}
        {windowElements}

        {/* Doors */}
        {doorElements}

        {/* Zone labels + areas */}
        {zoneLabelElements}

        {/* Dimension lines */}
        {dimElements}

        {/* Badge strip */}
        {badges.length > 0 && (
          <g>
            <rect x={ox + drawL + 4} y={oy} width={22} height={badges.length * 22 + 6} rx={4} fill="#1e293b" opacity={0.8} />
            {badges.map((b, i) => (
              <text key={b} x={ox + drawL + 15} y={oy + 16 + i * 22} textAnchor="middle" fontSize="12">{b}</text>
            ))}
          </g>
        )}

        {/* North arrow */}
        <g opacity={0.4}>
          <text x={SVG_W - 18} y={oy + 14} textAnchor="middle" fontSize="9" fill="#64748b">N</text>
          <line x1={SVG_W - 18} y1={oy + 17} x2={SVG_W - 18} y2={oy + 28} stroke="#64748b" strokeWidth={1.2} />
          <polygon points={`${SVG_W - 18},${oy + 17} ${SVG_W - 21},${oy + 24} ${SVG_W - 15},${oy + 24}`} fill="#64748b" />
        </g>

        {/* Scale bar */}
        {(() => {
          const barPx = 1 * scale;
          const bx = ox;
          const by = oy + drawW + 38;
          return (
            <g opacity={0.5}>
              <rect x={bx} y={by} width={barPx} height={3} fill="#64748b" />
              <text x={bx + barPx / 2} y={by + 11} textAnchor="middle" fontSize="8" fill="#64748b" fontFamily="monospace">1 m</text>
            </g>
          );
        })()}
      </svg>
    </div>
  );
}