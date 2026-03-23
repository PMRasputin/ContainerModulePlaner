import React, { useState, useMemo } from "react";
import { getWindowType, getDoorType } from "@/components/configurator/windowDoorTypes";
import { getRalColor } from "@/components/configurator/ralColors";
import { getModuleDef, getBoundingBox, GRID_UNIT } from "@/hooks/useModuleLayout";
import StructuralCheckPanel from "./StructuralCheckPanel";

// ── Facade material definitions ───────────────────────────────────────────────
const FACADE_MATERIALS = [
  { key: "sandwich_weiss",  label: "Sandwich weiß",   color: "#e2e8f0", lineColor: "#94a3b8", pattern: "panel" },
  { key: "sandwich_grau",   label: "Sandwich grau",   color: "#64748b", lineColor: "#475569", pattern: "panel" },
  { key: "metall",          label: "Metallfassade",   color: "#7c8ba1", lineColor: "#5a6a80", pattern: "metal" },
  { key: "holz",            label: "Holzfassade",     color: "#92613a", lineColor: "#6b4423", pattern: "wood" },
  { key: "glas",            label: "Glasfassade",     color: "#7dd3fc", lineColor: "#38bdf8", pattern: "glass" },
];

const WALLS_CONFIG = [
  { id: "front",  label: "Front",  wallKey: "bottom", axis: "x" },
  { id: "back",   label: "Rück",   wallKey: "top",    axis: "x" },
  { id: "left",   label: "Links",  wallKey: "left",   axis: "y" },
  { id: "right",  label: "Rechts", wallKey: "right",  axis: "y" },
];

const CONTAINER_H = 2.59; // m per level
const LEVEL_COLORS = ["#f59e0b", "#6366f1", "#4ade80"];
const LEVEL_LABELS = ["EG", "1. OG", "2. OG"];

function toGrid(val) { return Math.round(val / GRID_UNIT); }
function fromGrid(val) { return val * GRID_UNIT; }

/**
 * For a given facade side, determine which modules are "visible" on that face.
 * Front/Back → modules at the min/max Y edge for each X column
 * Left/Right → modules at the min/max X edge for each Y row
 */
function getVisibleModulesForSide(modules, wallKey) {
  if (modules.length === 0) return [];

  const results = [];

  if (wallKey === "bottom" || wallKey === "top") {
    // Front (bottom) = modules at the minimum gy edge across all X positions
    // Back  (top)    = modules at the maximum gy+gh edge
    const bbox = getBoundingBox(modules);
    const edgeY = wallKey === "bottom" ? fromGrid(Math.min(...modules.map(m => m.gy))) : null;

    // Group by level
    const byLevel = {};
    for (const m of modules) {
      const lv = m.level ?? 0;
      if (!byLevel[lv]) byLevel[lv] = [];
      byLevel[lv].push(m);
    }

    for (const [lvStr, lvMods] of Object.entries(byLevel)) {
      const lv = Number(lvStr);
      // Find the extreme Y row for this level
      const gyEdge = wallKey === "bottom"
        ? Math.min(...lvMods.map(m => m.gy))
        : Math.max(...lvMods.map(m => { const def = getModuleDef(m); return m.gy + toGrid(def.width); }));

      for (const m of lvMods) {
        const def = getModuleDef(m);
        const mMinGy = m.gy;
        const mMaxGy = m.gy + toGrid(def.width);
        const onFront = wallKey === "bottom" ? mMinGy === gyEdge : mMaxGy === gyEdge;
        if (onFront) {
          results.push({ ...m, _def: def, _level: lv, _facadePos: fromGrid(m.gx), _facadeLen: def.length });
        }
      }
    }
  } else {
    // Left/Right
    const byLevel = {};
    for (const m of modules) {
      const lv = m.level ?? 0;
      if (!byLevel[lv]) byLevel[lv] = [];
      byLevel[lv].push(m);
    }

    for (const [lvStr, lvMods] of Object.entries(byLevel)) {
      const lv = Number(lvStr);
      const gxEdge = wallKey === "left"
        ? Math.min(...lvMods.map(m => m.gx))
        : Math.max(...lvMods.map(m => { const def = getModuleDef(m); return m.gx + toGrid(def.length); }));

      for (const m of lvMods) {
        const def = getModuleDef(m);
        const mMinGx = m.gx;
        const mMaxGx = m.gx + toGrid(def.length);
        const onSide = wallKey === "left" ? mMinGx === gxEdge : mMaxGx === gxEdge;
        if (onSide) {
          results.push({ ...m, _def: def, _level: lv, _facadePos: fromGrid(m.gy), _facadeLen: def.width });
        }
      }
    }
  }

  return results;
}

// ── SVG Facade Elevation ──────────────────────────────────────────────────────
function FacadeElevation({ wallId, wallKey, modules, elements, material }) {
  const visibleModules = useMemo(() => getVisibleModulesForSide(modules, wallKey), [modules, wallKey]);

  const levels = useMemo(() => [...new Set(visibleModules.map(m => m._level))].sort((a,b)=>a-b), [visibleModules]);
  const numLevels = levels.length > 0 ? levels.length : 1;

  // Total facade width = full span of visible modules on this side
  const allPos = visibleModules.map(m => m._facadePos);
  const allEnd = visibleModules.map(m => m._facadePos + m._facadeLen);
  const minPos = allPos.length > 0 ? Math.min(...allPos) : 0;
  const maxPos = allEnd.length > 0 ? Math.max(...allEnd) : 6;
  const totalFacadeW = maxPos - minPos;
  const totalFacadeH = CONTAINER_H * numLevels;

  const SVG_W = 580;
  const SVG_H = 240;
  const PAD_X = 50;
  const PAD_Y = 30;
  const drawW = SVG_W - PAD_X * 2;
  const drawH = SVG_H - PAD_Y * 2;
  const scale = Math.min(drawW / Math.max(totalFacadeW, 1), drawH / Math.max(totalFacadeH, 1));

  const fW = totalFacadeW * scale;
  const fH = totalFacadeH * scale;
  const ox = (SVG_W - fW) / 2;
  const oy = (SVG_H - fH) / 2;

  const mat = FACADE_MATERIALS.find((m) => m.key === material) || FACADE_MATERIALS[0];

  const patternId = `facpat-${wallId}`;

  // Map: moduleId → elements on this wall
  const elementsByModule = useMemo(() => {
    const map = {};
    for (const m of visibleModules) map[m.id] = [];
    // Assign elements to modules based on position overlap
    for (const el of (elements || [])) {
      if (el.wall !== wallKey) continue;
      // Find which module this element's position falls into
      const match = visibleModules.find(m => {
        const start = m._facadePos;
        const end = m._facadePos + m._facadeLen;
        return el.pos >= start && el.pos < end;
      });
      if (match) {
        if (!map[match.id]) map[match.id] = [];
        map[match.id].push(el);
      } else {
        // Fallback: just add to first module
        if (visibleModules.length > 0) {
          if (!map[visibleModules[0].id]) map[visibleModules[0].id] = [];
          map[visibleModules[0].id].push(el);
        }
      }
    }
    return map;
  }, [visibleModules, elements, wallKey]);

  if (visibleModules.length === 0) {
    return (
      <svg viewBox={`0 0 ${SVG_W} ${SVG_H}`} className="w-full" style={{ maxHeight: 240 }}>
        <text x={SVG_W/2} y={SVG_H/2} textAnchor="middle" fontSize="11" fill="#475569">
          Keine Module auf dieser Seite
        </text>
      </svg>
    );
  }

  return (
    <svg viewBox={`0 0 ${SVG_W} ${SVG_H}`} className="w-full" style={{ maxHeight: 240 }}>
      <defs>
        {mat.pattern === "panel" && (
          <pattern id={patternId} x={ox} y={oy} width={scale * 1.2} height={scale * 0.6} patternUnits="userSpaceOnUse">
            <rect width={scale * 1.2} height={scale * 0.6} fill={mat.color} />
            <line x1={0} y1={scale * 0.6} x2={scale * 1.2} y2={scale * 0.6} stroke={mat.lineColor} strokeWidth={0.8} opacity={0.5} />
          </pattern>
        )}
        {mat.pattern === "wood" && (
          <pattern id={patternId} x={ox} y={oy} width={fW} height={scale * 0.18} patternUnits="userSpaceOnUse">
            <rect width={fW} height={scale * 0.18} fill={mat.color} />
            <line x1={0} y1={scale * 0.18} x2={fW} y2={scale * 0.18} stroke={mat.lineColor} strokeWidth={0.9} opacity={0.6} />
          </pattern>
        )}
        {mat.pattern === "metal" && (
          <pattern id={patternId} x={ox} y={oy} width={scale * 0.5} height={fH} patternUnits="userSpaceOnUse">
            <rect width={scale * 0.5} height={fH} fill={mat.color} />
            <line x1={scale * 0.5} y1={0} x2={scale * 0.5} y2={fH} stroke={mat.lineColor} strokeWidth={0.6} opacity={0.45} />
          </pattern>
        )}
        {mat.pattern === "glass" && (
          <pattern id={patternId} x={ox} y={oy} width={scale * 1.5} height={scale * 1.0} patternUnits="userSpaceOnUse">
            <rect width={scale * 1.5} height={scale * 1.0} fill={mat.color} opacity={0.55} />
            <line x1={scale * 1.5} y1={0} x2={scale * 1.5} y2={scale * 1.0} stroke={mat.lineColor} strokeWidth={0.7} opacity={0.5} />
            <line x1={0} y1={scale * 1.0} x2={scale * 1.5} y2={scale * 1.0} stroke={mat.lineColor} strokeWidth={0.7} opacity={0.5} />
          </pattern>
        )}
        <clipPath id={`clip-${wallId}`}>
          <rect x={ox} y={oy} width={fW} height={fH} />
        </clipPath>
      </defs>

      {/* Render per-level rows, per-module segments */}
      {levels.map((lv) => {
        const levelMods = visibleModules.filter(m => m._level === lv);
        const lvIdx = levels.indexOf(lv); // 0 = EG at bottom
        const lvY = oy + fH - (lvIdx + 1) * CONTAINER_H * scale;
        const lvH = CONTAINER_H * scale;

        return (
          <g key={lv}>
            {/* Level background strip */}
            <rect x={ox} y={lvY} width={fW} height={lvH}
              fill={mat.pattern === "glass" ? "#7dd3fc" : `url(#${patternId})`}
              fillOpacity={mat.pattern === "glass" ? 0.18 : 1}
            />

            {/* Level divider line (between floors) */}
            {lvIdx > 0 && (
              <line x1={ox} y1={lvY + lvH} x2={ox + fW} y2={lvY + lvH}
                stroke="#1e293b" strokeWidth={3} />
            )}

            {/* Level label badge */}
            <rect x={ox + 3} y={lvY + 3} width={26} height={11} rx={2}
              fill={LEVEL_COLORS[lv] ?? "#94a3b8"} fillOpacity={0.3}
              stroke={LEVEL_COLORS[lv] ?? "#94a3b8"} strokeOpacity={0.6} strokeWidth={0.8} />
            <text x={ox + 16} y={lvY + 11} textAnchor="middle" fontSize={7}
              fill={LEVEL_COLORS[lv] ?? "#94a3b8"} fontWeight="700" fontFamily="monospace">
              {LEVEL_LABELS[lv] ?? `L${lv}`}
            </text>

            {/* Module segments */}
            {levelMods.map((m) => {
              const mX = ox + (m._facadePos - minPos) * scale;
              const mW = m._facadeLen * scale;
              const mEls = elementsByModule[m.id] || [];

              return (
                <g key={m.id}>
                  {/* Module separation joint */}
                  <line x1={mX} y1={lvY} x2={mX} y2={lvY + lvH}
                    stroke="#0f172a" strokeWidth={3} />

                  {/* Module end joint */}
                  <line x1={mX + mW} y1={lvY} x2={mX + mW} y2={lvY + lvH}
                    stroke="#0f172a" strokeWidth={3} />

                  {/* Module top rail */}
                  <rect x={mX} y={lvY} width={mW} height={4} fill="#1e293b" opacity={0.7} />
                  {/* Module bottom rail */}
                  <rect x={mX} y={lvY + lvH - 4} width={mW} height={4} fill="#1e293b" opacity={0.7} />

                  {/* Openings */}
                  {mEls.map((el) => {
                    const def = el.kind === "window" ? getWindowType(el.type) : getDoorType(el.type);
                    const elWm = (el.width_mm ?? def.width_mm) / 1000;
                    const elW = elWm * scale;
                    const isWindow = el.kind === "window";
                    const elHm = isWindow ? 0.70 : 2.1;
                    const elH = elHm * scale;
                    // Position relative to module start
                    const relPos = el.pos - m._facadePos;
                    const elX = mX + relPos * scale - elW / 2;
                    const elY = isWindow ? lvY + lvH - (0.9 + 0.70) * scale : lvY + lvH - 2.1 * scale;

                    return (
                      <g key={el.id} clipPath={`url(#clip-${wallId})`}>
                        <rect x={elX} y={elY} width={elW} height={elH} fill="#0f172a" />
                        {isWindow ? (
                          <>
                            <rect x={elX} y={elY} width={elW} height={elH} fill="#7dd3fc" opacity={0.55} />
                            <rect x={elX} y={elY} width={elW} height={elH} fill="none" stroke="#38bdf8" strokeWidth={1.2} />
                            <line x1={elX + elW/2} y1={elY} x2={elX + elW/2} y2={elY + elH} stroke="#38bdf8" strokeWidth={0.8} opacity={0.7} />
                            <line x1={elX} y1={elY + elH/2} x2={elX + elW} y2={elY + elH/2} stroke="#38bdf8" strokeWidth={0.8} opacity={0.7} />
                            <rect x={elX+2} y={elY+2} width={elW*0.35} height={elH*0.3} fill="white" opacity={0.12} />
                          </>
                        ) : (
                          <>
                            <rect x={elX} y={elY} width={elW} height={elH} fill="#1e293b" />
                            <rect x={elX} y={elY} width={elW} height={elH} fill="none" stroke="#f59e0b" strokeWidth={1.2} />
                            <line x1={elX + elW/2} y1={elY} x2={elX + elW/2} y2={elY + elH} stroke="#f59e0b" strokeWidth={0.7} opacity={0.6} />
                            <circle cx={elX + elW*0.75} cy={elY + elH*0.5} r={2} fill="#f59e0b" opacity={0.8} />
                          </>
                        )}
                      </g>
                    );
                  })}
                </g>
              );
            })}
          </g>
        );
      })}

      {/* Outer border */}
      <rect x={ox} y={oy} width={fW} height={fH} fill="none" stroke="#334155" strokeWidth={1.5} />

      {/* Ground line */}
      <line x1={ox-10} y1={oy+fH} x2={ox+fW+10} y2={oy+fH} stroke="#475569" strokeWidth={2} />

      {/* Dimension: total width */}
      <line x1={ox} y1={oy+fH+12} x2={ox+fW} y2={oy+fH+12} stroke="#475569" strokeWidth={0.8} />
      <text x={ox+fW/2} y={oy+fH+22} textAnchor="middle" fontSize="9" fill="#64748b" fontFamily="monospace">
        {totalFacadeW.toFixed(2)} m
      </text>

      {/* Dimension: total height */}
      <line x1={ox-18} y1={oy} x2={ox-18} y2={oy+fH} stroke="#475569" strokeWidth={0.8} />
      <text x={ox-22} y={oy+fH/2} textAnchor="middle" fontSize="9" fill="#64748b" fontFamily="monospace"
        transform={`rotate(-90,${ox-22},${oy+fH/2})`}>{totalFacadeH.toFixed(2)} m</text>

      {/* Per-module width dimension ticks */}
      {visibleModules.filter(m => m._level === levels[0]).map((m) => {
        const mX = ox + (m._facadePos - minPos) * scale;
        const mW = m._facadeLen * scale;
        return (
          <g key={`dim-${m.id}`}>
            <line x1={mX} y1={oy+fH+6} x2={mX+mW} y2={oy+fH+6} stroke="#334155" strokeWidth={0.6} />
            <text x={mX+mW/2} y={oy+fH+14} textAnchor="middle" fontSize="7" fill="#475569" fontFamily="monospace">
              {m._facadeLen.toFixed(1)} m
            </text>
          </g>
        );
      })}

      {/* Wall label */}
      <text x={ox+fW/2} y={oy-8} textAnchor="middle" fontSize="9" fill="#94a3b8" fontFamily="sans-serif" fontWeight="600">
        {WALLS_CONFIG.find(w => w.wallKey === wallKey)?.label ?? wallKey}seite
        {" · "}{visibleModules.filter(m => m._level === levels[0]).length} Module
        {numLevels > 1 ? ` · ${numLevels} Ebenen` : ""}
      </text>
    </svg>
  );
}

// ══ Main FacadeView Component ════════════════════════════════════════════════
export default function FacadeView({ config, elements, modules = [] }) {
  const [material, setMaterial] = useState("sandwich_weiss");
  const [activeWall, setActiveWall] = useState("front");

  const active = WALLS_CONFIG.find(w => w.id === activeWall);

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Fassadenansicht</span>
        <span className="text-[10px] text-slate-500">
          {modules.length} Module · {(elements || []).length} Öffnungen
        </span>
      </div>

      {/* Material selector */}
      <div className="flex flex-wrap gap-1.5">
        {FACADE_MATERIALS.map((mat) => (
          <button
            key={mat.key}
            onClick={() => setMaterial(mat.key)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] border transition-all font-medium ${
              material === mat.key
                ? "bg-slate-700 border-slate-500 text-white"
                : "border-slate-700/50 text-slate-400 hover:border-slate-600 hover:text-slate-300"
            }`}
          >
            <span className="w-3 h-3 rounded-sm inline-block border border-white/20 shrink-0"
              style={{ background: mat.color }} />
            {mat.label}
          </button>
        ))}
      </div>

      {/* Wall tabs */}
      <div className="flex gap-1">
        {WALLS_CONFIG.map((w) => (
          <button
            key={w.id}
            onClick={() => setActiveWall(w.id)}
            className={`px-3 py-1 rounded-md text-[11px] font-medium border transition-all ${
              activeWall === w.id
                ? "bg-amber-400/15 border-amber-500/40 text-amber-300"
                : "border-slate-700/50 text-slate-500 hover:text-slate-300"
            }`}
          >
            {w.label}
          </button>
        ))}
      </div>

      {/* Facade drawing */}
      <div className="bg-slate-950/80 border border-slate-700/50 rounded-xl p-3">
        {active && (
          <FacadeElevation
            wallId={active.id}
            wallKey={active.wallKey}
            modules={modules}
            elements={elements}
            material={material}
          />
        )}
      </div>

      {/* Structural check */}
      <StructuralCheckPanel config={config} modules={modules} />

      {/* Element count per wall */}
      <div className="grid grid-cols-4 gap-1">
        {WALLS_CONFIG.map((w) => {
          const cnt = (elements || []).filter(el => el.wall === w.wallKey).length;
          return (
            <div key={w.id} className="bg-slate-900/60 border border-slate-700/40 rounded-lg p-2 text-center">
              <div className="text-[10px] text-slate-500">{w.label}</div>
              <div className="text-sm font-bold text-slate-300">{cnt}</div>
              <div className="text-[9px] text-slate-600">Öffn.</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}