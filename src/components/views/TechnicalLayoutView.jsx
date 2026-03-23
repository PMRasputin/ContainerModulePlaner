/**
 * TechnicalLayoutView — engineering/modular 2D layout view.
 * Shows module grid, axes, dimensions, connections — NOT a floor plan.
 */
import React, { useMemo } from "react";
import { getModuleDef, getBoundingBox } from "@/hooks/useModuleLayout";

const SVG_W = 680;
const SVG_H = 400;
const PAD = 72;

function toGrid(v) { return Math.round(v / 0.5); }

const MODULE_COLORS = [
  { stroke: "#6366f1", fill: "#1e1b4b", label: "#a5b4fc" },
  { stroke: "#f59e0b", fill: "#1c1400", label: "#fde68a" },
  { stroke: "#4ade80", fill: "#0a1f12", label: "#86efac" },
  { stroke: "#38bdf8", fill: "#0c1a27", label: "#7dd3fc" },
  { stroke: "#f472b6", fill: "#1f0a1a", label: "#f9a8d4" },
  { stroke: "#e879f9", fill: "#1a0a2e", label: "#f0abfc" },
];

function getModuleColor(m, index) {
  if (m.type === "custom") return { stroke: "#e879f9", fill: "#1a0a2e", label: "#f0abfc" };
  return MODULE_COLORS[index % MODULE_COLORS.length];
}

export default function TechnicalLayoutView({ modules, config }) {
  const bbox = useMemo(() => getBoundingBox(modules), [modules]);
  const totalL = bbox.maxX - bbox.minX;
  const totalW = bbox.maxY - bbox.minY;

  const scale = useMemo(() => {
    const sx = (SVG_W - PAD * 2) / Math.max(totalL, 1);
    const sy = (SVG_H - PAD * 2) / Math.max(totalW, 1);
    return Math.min(sx, sy, 70);
  }, [totalL, totalW]);

  const fW = totalL * scale;
  const fH = totalW * scale;
  const ox = (SVG_W - fW) / 2;
  const oy = (SVG_H - fH) / 2;

  // Grid spacing: 0.5m
  const UNIT = 0.5;
  const gridStep = UNIT * scale;

  // Module connections: find touching pairs
  const connections = useMemo(() => {
    const pairs = [];
    for (let i = 0; i < modules.length; i++) {
      for (let j = i + 1; j < modules.length; j++) {
        const a = modules[i], b = modules[j];
        const da = getModuleDef(a), db = getModuleDef(b);
        const agx2 = a.gx + toGrid(da.length), agy2 = a.gy + toGrid(da.width);
        const bgx2 = b.gx + toGrid(db.length), bgy2 = b.gy + toGrid(db.width);
        const touchX = agx2 === b.gx || bgx2 === a.gx;
        const touchY = agy2 === b.gy || bgy2 === a.gy;
        const overlapX = a.gx < bgx2 && agx2 > b.gx;
        const overlapY = a.gy < bgy2 && agy2 > b.gy;
        if ((touchX && overlapY) || (touchY && overlapX)) {
          pairs.push({ a, b, da, db });
        }
      }
    }
    return pairs;
  }, [modules]);

  const totalArea = useMemo(() =>
    modules.reduce((s, m) => { const d = getModuleDef(m); return s + d.length * d.width; }, 0),
    [modules]
  );

  // Axis ticks along X
  const xTicks = useMemo(() => {
    const ticks = [];
    for (let x = 0; x <= totalL + 0.01; x += UNIT) {
      ticks.push(Math.round(x * 100) / 100);
    }
    return ticks;
  }, [totalL]);

  // Axis ticks along Y
  const yTicks = useMemo(() => {
    const ticks = [];
    for (let y = 0; y <= totalW + 0.01; y += UNIT) {
      ticks.push(Math.round(y * 100) / 100);
    }
    return ticks;
  }, [totalW]);

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">Technische 2D-Ansicht — Modulstruktur</h3>
          <p className="text-[10px] text-slate-500 mt-0.5">Modulare Anordnung · Raster 0.5 m · {modules.length} Module · {totalArea.toFixed(1)} m²</p>
        </div>
        <div className="flex gap-2">
          <div className="flex items-center gap-1 text-[10px] text-slate-500">
            <div className="w-4 h-0.5 bg-emerald-500/60 rounded" />
            <span>Verbindung</span>
          </div>
          <div className="flex items-center gap-1 text-[10px] text-slate-500">
            <div className="w-3 h-3 border border-indigo-400/60 rounded-sm" />
            <span>Modul</span>
          </div>
        </div>
      </div>

      {/* SVG Technical Drawing */}
      <div className="bg-[#060c16] border border-slate-700/60 rounded-xl overflow-hidden">
        <svg viewBox={`0 0 ${SVG_W} ${SVG_H}`} className="w-full" style={{ maxHeight: 420 }}>
          <defs>
            {/* Engineering grid */}
            <pattern id="techGrid" patternUnits="userSpaceOnUse" width={gridStep} height={gridStep}
              x={ox} y={oy}>
              <path d={`M ${gridStep} 0 L 0 0 0 ${gridStep}`} fill="none" stroke="#1e293b" strokeWidth="0.6" />
            </pattern>
            <pattern id="techGridMajor" patternUnits="userSpaceOnUse" width={gridStep * 2} height={gridStep * 2}
              x={ox} y={oy}>
              <path d={`M ${gridStep * 2} 0 L 0 0 0 ${gridStep * 2}`} fill="none" stroke="#253347" strokeWidth="1" />
            </pattern>
          </defs>

          {/* Background */}
          <rect width={SVG_W} height={SVG_H} fill="#060c16" />

          {/* Grid */}
          <rect x={ox} y={oy} width={fW} height={fH} fill="url(#techGrid)" />
          <rect x={ox} y={oy} width={fW} height={fH} fill="url(#techGridMajor)" />

          {/* Axis lines (extend beyond modules) */}
          <line x1={ox - 10} y1={oy} x2={ox + fW + 10} y2={oy} stroke="#253347" strokeWidth="1" />
          <line x1={ox - 10} y1={oy + fH} x2={ox + fW + 10} y2={oy + fH} stroke="#253347" strokeWidth="1" />
          <line x1={ox} y1={oy - 10} x2={ox} y2={oy + fH + 10} stroke="#253347" strokeWidth="1" />
          <line x1={ox + fW} y1={oy - 10} x2={ox + fW} y2={oy + fH + 10} stroke="#253347" strokeWidth="1" />

          {/* X-axis ticks */}
          {xTicks.map((x, i) => {
            const sx = ox + x * scale;
            const isMajor = i % 2 === 0;
            return (
              <g key={`xt-${i}`}>
                <line x1={sx} y1={oy + fH} x2={sx} y2={oy + fH + (isMajor ? 8 : 4)} stroke="#334155" strokeWidth={isMajor ? 1 : 0.6} />
                {isMajor && (
                  <text x={sx} y={oy + fH + 18} textAnchor="middle" fontSize="7" fill="#475569" fontFamily="monospace">{x.toFixed(1)}</text>
                )}
              </g>
            );
          })}
          {/* Y-axis ticks */}
          {yTicks.map((y, i) => {
            const sy = oy + y * scale;
            const isMajor = i % 2 === 0;
            return (
              <g key={`yt-${i}`}>
                <line x1={ox} y1={sy} x2={ox - (isMajor ? 8 : 4)} y2={sy} stroke="#334155" strokeWidth={isMajor ? 1 : 0.6} />
                {isMajor && (
                  <text x={ox - 12} y={sy + 3} textAnchor="end" fontSize="7" fill="#475569" fontFamily="monospace">{y.toFixed(1)}</text>
                )}
              </g>
            );
          })}
          {/* Axis labels */}
          <text x={ox + fW / 2} y={oy + fH + 34} textAnchor="middle" fontSize="8" fill="#334155" fontFamily="monospace">X [m]</text>
          <text x={ox - 28} y={oy + fH / 2} textAnchor="middle" fontSize="8" fill="#334155" fontFamily="monospace"
            transform={`rotate(-90, ${ox - 28}, ${oy + fH / 2})`}>Y [m]</text>

          {/* Module connections (drawn below modules) */}
          {connections.map(({ a, b, da, db }, i) => {
            const aCx = ox + (a.gx * 0.5 + da.length / 2 - bbox.minX) * scale;
            const aCy = oy + (a.gy * 0.5 + da.width / 2 - bbox.minY) * scale;
            const bCx = ox + (b.gx * 0.5 + db.length / 2 - bbox.minX) * scale;
            const bCy = oy + (b.gy * 0.5 + db.width / 2 - bbox.minY) * scale;
            return (
              <line key={i} x1={aCx} y1={aCy} x2={bCx} y2={bCy}
                stroke="#22c55e" strokeWidth="1.5" strokeDasharray="4 2" opacity="0.45" />
            );
          })}

          {/* Modules */}
          {modules.map((m, idx) => {
            const def = getModuleDef(m);
            const colors = getModuleColor(m, idx);
            const px = ox + (m.gx * 0.5 - bbox.minX) * scale;
            const py = oy + (m.gy * 0.5 - bbox.minY) * scale;
            const pw = def.length * scale;
            const ph = def.width * scale;
            const cx = px + pw / 2, cy = py + ph / 2;

            return (
              <g key={m.id}>
                {/* Module body */}
                <rect x={px} y={py} width={pw} height={ph} rx={2}
                  fill={colors.fill} stroke={colors.stroke} strokeWidth="1.5" />

                {/* Cross-hatch pattern inside */}
                {Array.from({ length: Math.ceil(pw / 12) }, (_, i) => (
                  <line key={`v${i}`} x1={px + i * 12} y1={py} x2={px + i * 12} y2={py + ph}
                    stroke={colors.stroke} strokeWidth="0.3" opacity="0.15" />
                ))}
                {Array.from({ length: Math.ceil(ph / 12) }, (_, i) => (
                  <line key={`h${i}`} x1={px} y1={py + i * 12} x2={px + pw} y2={py + i * 12}
                    stroke={colors.stroke} strokeWidth="0.3" opacity="0.15" />
                ))}

                {/* Corner markers — engineering style */}
                {[[0,0],[pw,0],[0,ph],[pw,ph]].map(([dx, dy], ci) => (
                  <g key={ci}>
                    <line x1={px+dx} y1={py+dy} x2={px+dx+(dx===0?8:-8)} y2={py+dy} stroke={colors.stroke} strokeWidth="1.5" opacity="0.7" />
                    <line x1={px+dx} y1={py+dy} x2={px+dx} y2={py+dy+(dy===0?8:-8)} stroke={colors.stroke} strokeWidth="1.5" opacity="0.7" />
                  </g>
                ))}

                {/* Center cross */}
                <line x1={cx - 6} y1={cy} x2={cx + 6} y2={cy} stroke={colors.stroke} strokeWidth="0.8" opacity="0.5" />
                <line x1={cx} y1={cy - 6} x2={cx} y2={cy + 6} stroke={colors.stroke} strokeWidth="0.8" opacity="0.5" />

                {/* Module type label */}
                <text x={cx} y={cy - 7} textAnchor="middle" fontSize={Math.min(11, pw * 0.1)}
                  fill={colors.label} fontFamily="monospace" fontWeight="700">
                  {m.type === "custom" ? "CUSTOM" : `${def.length}m`}
                </text>
                {/* Dimension label */}
                <text x={cx} y={cy + 6} textAnchor="middle" fontSize={Math.min(8, pw * 0.08)}
                  fill={colors.label} fontFamily="monospace" opacity="0.65">
                  {def.length}×{def.width} m
                </text>

                {/* Dimension arrows: width */}
                <line x1={px + 2} y1={py - 7} x2={px + pw - 2} y2={py - 7} stroke={colors.stroke} strokeWidth="0.8" opacity="0.5" />
                <text x={cx} y={py - 10} textAnchor="middle" fontSize="7" fill={colors.stroke} fontFamily="monospace" opacity="0.6">
                  {def.length} m
                </text>
                {/* Dimension arrows: height */}
                <line x1={px + pw + 7} y1={py + 2} x2={px + pw + 7} y2={py + ph - 2} stroke={colors.stroke} strokeWidth="0.8" opacity="0.5" />
                <text x={px + pw + 16} y={cy + 3} textAnchor="middle" fontSize="7" fill={colors.stroke} fontFamily="monospace" opacity="0.6"
                  transform={`rotate(-90, ${px + pw + 16}, ${cy})`}>{def.width} m</text>

                {/* Module index badge */}
                <rect x={px + 3} y={py + 3} width={16} height={11} rx={2} fill={colors.stroke} opacity="0.25" />
                <text x={px + 11} y={py + 11} textAnchor="middle" fontSize="7" fill={colors.label} fontFamily="monospace" fontWeight="700">
                  M{idx + 1}
                </text>
              </g>
            );
          })}

          {/* Overall dimension */}
          <line x1={ox} y1={oy + fH + 28} x2={ox + fW} y2={oy + fH + 28} stroke="#475569" strokeWidth="1" />
          <line x1={ox} y1={oy + fH + 24} x2={ox} y2={oy + fH + 32} stroke="#475569" strokeWidth="1" />
          <line x1={ox + fW} y1={oy + fH + 24} x2={ox + fW} y2={oy + fH + 32} stroke="#475569" strokeWidth="1" />
          <text x={ox + fW / 2} y={oy + fH + 42} textAnchor="middle" fontSize="9" fill="#94a3b8" fontFamily="monospace" fontWeight="600">
            Gesamtlänge: {totalL.toFixed(2)} m
          </text>

          {/* Title block (bottom right) */}
          <rect x={SVG_W - 130} y={SVG_H - 36} width={120} height={30} rx={3}
            fill="#0f1825" stroke="#253347" strokeWidth="1" />
          <text x={SVG_W - 70} y={SVG_H - 22} textAnchor="middle" fontSize="7.5" fill="#475569" fontFamily="monospace">TECHNISCHE ANSICHT</text>
          <text x={SVG_W - 70} y={SVG_H - 11} textAnchor="middle" fontSize="7" fill="#334155" fontFamily="monospace">
            {modules.length} MOD · {totalArea.toFixed(1)} m²
          </text>
        </svg>
      </div>

      {/* Module table */}
      <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${Math.min(modules.length, 4)}, 1fr)` }}>
        {modules.map((m, idx) => {
          const def = getModuleDef(m);
          const colors = getModuleColor(m, idx);
          return (
            <div key={m.id} className="bg-slate-900/60 border rounded-lg p-2 text-center"
              style={{ borderColor: colors.stroke + "40" }}>
              <div className="text-[9px] font-mono font-bold" style={{ color: colors.label }}>M{idx + 1}</div>
              <div className="text-[10px] text-slate-400 font-mono">{def.length}×{def.width} m</div>
              <div className="text-[9px] text-slate-600">{(def.length * def.width).toFixed(1)} m²</div>
              {m.type === "custom" && <div className="text-[8px] text-fuchsia-400 mt-0.5">CUSTOM</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}