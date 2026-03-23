import React, { useRef, useState, useCallback, useEffect, useMemo } from "react";
import { getWindowType, getDoorType, WINDOW_TYPES, DOOR_TYPES } from "@/components/configurator/windowDoorTypes";
import { getRalColor } from "@/components/configurator/ralColors";
import { Trash2 } from "lucide-react";
import { MIN_EDGE_GAP, clampedPos, validatePlacement, getElementWidth, wallLength } from "./usePlacement";
import SnapGuides from "./SnapGuides";
import DimensionChains, { DimArrowDefs } from "./DimensionChains";
import { validateFloorplanElements } from "./CollisionDetector";
import CollisionWarnings, { CollisionStatusIndicator } from "./CollisionWarnings";
import { getModuleDef, getBoundingBox, GRID_UNIT } from "@/hooks/useModuleLayout";
import { validateFloorplanStructure } from "@/lib/floorplanStructure";

const SVG_W = 720;
const SVG_H = 480;
const PAD   = 72;

// Module accent colors — each module gets a distinct tint
const MODULE_COLORS = [
  "#f59e0b", "#6366f1", "#4ade80", "#38bdf8", "#f87171",
  "#e879f9", "#fb923c", "#a3e635",
];

const USAGE_LABEL = {
  buero: "Büro", lager: "Lager", wohnen: "Wohnen", sanitaer: "Sanitär", technik: "Technik",
};

const FLOOR_FILL = {
  standard_sperrholz: "#1c1208", vinyl: "#0f1228",
  epoxidharz: "#021810", fliesen: "#0f0f1e",
};

// Wall pattern fill per material
const WALL_PATTERNS = {
  sandwich_panel: "#cbd5e1",
  holzverkleidung: "#78350f",
  gipskarton: "#e2e8f0",
  standard_stahl: null, // uses RAL color
};

// ── Window shape ──────────────────────────────────────────────────────────────
function WindowShape({ el, ox, oy, drawL, drawW, wallT, scale, selected, onClick, onDragStart }) {
  const def = getWindowType(el.type);
  const widthM  = (el.width_mm  ?? def.width_mm)  / 1000;
  const widthPx = widthM * scale;
  let cx, cy, horizontal;
  switch (el.wall) {
    case "top":    cx = ox + el.pos * scale; cy = oy + wallT / 2;          horizontal = true;  break;
    case "bottom": cx = ox + el.pos * scale; cy = oy + drawW - wallT / 2;  horizontal = true;  break;
    case "left":   cx = ox + wallT / 2;      cy = oy + el.pos * scale;     horizontal = false; break;
    case "right":  cx = ox + drawL - wallT / 2; cy = oy + el.pos * scale;  horizontal = false; break;
    default: return null;
  }
  const hw = widthPx / 2, ht = wallT / 2;
  const x = horizontal ? cx - hw : cx - ht;
  const y = horizontal ? cy - ht : cy - hw;
  const w = horizontal ? widthPx : wallT;
  const h = horizontal ? wallT   : widthPx;
  return (
    <g style={{ cursor: "grab" }}
      onClick={(e) => { e.stopPropagation(); onClick(el.id); }}
      onMouseDown={(e) => { e.stopPropagation(); onDragStart(e, el.id); }}>
      <rect x={x} y={y} width={w} height={h} fill="#060d18" />
      <rect x={x+1} y={y+1} width={w-2} height={h-2} fill="#7dd3fc" opacity={0.45} stroke="#38bdf8" strokeWidth={1.2} />
      {horizontal
        ? <line x1={cx} y1={cy-ht} x2={cx} y2={cy+ht} stroke="#38bdf8" strokeWidth={0.8} />
        : <line x1={cx-ht} y1={cy} x2={cx+ht} y2={cy} stroke="#38bdf8" strokeWidth={0.8} />
      }
      {selected && <rect x={x-3} y={y-3} width={w+6} height={h+6} fill="none" stroke="#38bdf8" strokeWidth={2} strokeDasharray="4 2" rx={2} />}
    </g>
  );
}

// ── Door shape ────────────────────────────────────────────────────────────────
function DoorShape({ el, ox, oy, drawL, drawW, wallT, scale, selected, onClick, onDragStart, floorFill }) {
  const def = getDoorType(el.type);
  const widthM  = (el.width_mm  ?? def.width_mm)  / 1000;
  const widthPx = widthM * scale;
  const openDir = el.open_direction ?? "inward";
  const hinge   = el.hinge_side    ?? "left";
  let cx, cy, horizontal;
  switch (el.wall) {
    case "top":    cx = ox + el.pos * scale; cy = oy + wallT / 2;          horizontal = true;  break;
    case "bottom": cx = ox + el.pos * scale; cy = oy + drawW - wallT / 2;  horizontal = true;  break;
    case "left":   cx = ox + wallT / 2;      cy = oy + el.pos * scale;     horizontal = false; break;
    case "right":  cx = ox + drawL - wallT / 2; cy = oy + el.pos * scale;  horizontal = false; break;
    default: return null;
  }
  const hw = widthPx / 2, ht = wallT / 2;
  const x = horizontal ? cx - hw : cx - ht;
  const y = horizontal ? cy - ht : cy - hw;
  const w = horizontal ? widthPx : wallT;
  const h = horizontal ? wallT   : widthPx;

  let leafLine = null, arcPath = "", hingeDot = null;
  if (horizontal) {
    const roomSign  = el.wall === "top" ? 1 : -1;
    const dirSign   = openDir === "inward" ? roomSign : -roomSign;
    const pivotX    = hinge === "left" ? cx - hw : cx + hw;
    const openEndX  = hinge === "left" ? cx + hw : cx - hw;
    const pivotY    = cy + ht * dirSign;
    const leafEndY  = pivotY + widthPx * dirSign;
    const sweepFlag = hinge === "left" ? (dirSign > 0 ? 1 : 0) : (dirSign > 0 ? 0 : 1);
    arcPath  = `M${openEndX},${pivotY} A${widthPx},${widthPx} 0 0,${sweepFlag} ${pivotX},${leafEndY}`;
    leafLine = <line x1={pivotX} y1={pivotY} x2={pivotX} y2={leafEndY} stroke="#f59e0b" strokeWidth={2} />;
    hingeDot = <circle cx={pivotX} cy={pivotY} r={2.5} fill="#f59e0b" />;
  } else {
    const roomSign  = el.wall === "left" ? 1 : -1;
    const dirSign   = openDir === "inward" ? roomSign : -roomSign;
    const pivotY    = hinge === "left" ? cy - hw : cy + hw;
    const openEndY  = hinge === "left" ? cy + hw : cy - hw;
    const pivotX    = cx + ht * dirSign;
    const leafEndX  = pivotX + widthPx * dirSign;
    const sweepFlag = hinge === "left" ? (dirSign > 0 ? 0 : 1) : (dirSign > 0 ? 1 : 0);
    arcPath  = `M${pivotX},${openEndY} A${widthPx},${widthPx} 0 0,${sweepFlag} ${leafEndX},${pivotY}`;
    leafLine = <line x1={pivotX} y1={pivotY} x2={leafEndX} y2={pivotY} stroke="#f59e0b" strokeWidth={2} />;
    hingeDot = <circle cx={pivotX} cy={pivotY} r={2.5} fill="#f59e0b" />;
  }

  return (
    <g style={{ cursor: "grab" }}
      onClick={(e) => { e.stopPropagation(); onClick(el.id); }}
      onMouseDown={(e) => { e.stopPropagation(); onDragStart(e, el.id); }}>
      <rect x={x} y={y} width={w} height={h} fill={floorFill || "#060d18"} />
      {horizontal
        ? <line x1={cx-hw} y1={cy} x2={cx+hw} y2={cy} stroke="#f59e0b" strokeWidth={3} />
        : <line x1={cx} y1={cy-hw} x2={cx} y2={cy+hw} stroke="#f59e0b" strokeWidth={3} />
      }
      {leafLine}
      <path d={arcPath} fill="none" stroke="#f59e0b" strokeWidth={0.9} strokeDasharray="3 2" opacity={0.75} />
      {hingeDot}
      <rect x={x} y={y} width={w} height={h} fill="none" stroke="#f59e0b" strokeWidth={1.2} />
      {selected && <rect x={x-3} y={y-3} width={w+6} height={h+6} fill="none" stroke="#f59e0b" strokeWidth={2} strokeDasharray="4 2" rx={2} />}
    </g>
  );
}

// ── Ghost preview ─────────────────────────────────────────────────────────────
function GhostPreview({ mode, hoverWall, hoverPos, hoverValid, ox, oy, drawL, drawW, wallT, scale }) {
  if (!mode || !hoverWall || hoverPos == null) return null;
  const def = mode.kind === "window" ? getWindowType(mode.type) : getDoorType(mode.type);
  const hw = ((mode.width_mm ?? def.width_mm) / 1000 * scale) / 2;
  let x, y, w, h;
  switch (hoverWall) {
    case "top":    x = ox + hoverPos*scale - hw; y = oy;            w = hw*2; h = wallT; break;
    case "bottom": x = ox + hoverPos*scale - hw; y = oy+drawW-wallT;w = hw*2; h = wallT; break;
    case "left":   x = ox;             y = oy+hoverPos*scale-hw; w = wallT; h = hw*2; break;
    case "right":  x = ox+drawL-wallT; y = oy+hoverPos*scale-hw; w = wallT; h = hw*2; break;
    default: return null;
  }
  const c = hoverValid ? (mode.kind === "window" ? "#38bdf8" : "#f59e0b") : "#f87171";
  return (
    <g pointerEvents="none">
      <rect x={x} y={y} width={w} height={h} fill={c} opacity={hoverValid ? 0.35 : 0.2} rx={1} />
      <rect x={x} y={y} width={w} height={h} fill="none" stroke={c} strokeWidth={1.5} strokeDasharray={hoverValid ? "none" : "4 2"} rx={1} />
    </g>
  );
}

// ── Element Inspector ─────────────────────────────────────────────────────────
function ElementInspector({ el, onUpdate, onDelete }) {
  if (!el) return null;
  const def = el.kind === "window" ? getWindowType(el.type) : getDoorType(el.type);
  const types = el.kind === "window" ? WINDOW_TYPES : DOOR_TYPES;
  const wallLabels = { top: "Oben", bottom: "Unten", left: "Links", right: "Rechts" };
  const isWindow = el.kind === "window";
  const openDir = el.open_direction ?? "inward";
  const hinge   = el.hinge_side    ?? "left";
  return (
    <div className={`bg-slate-900 border rounded-xl p-3 mt-2 ${isWindow ? "border-sky-500/30" : "border-amber-500/30"}`}>
      <div className="flex items-center justify-between mb-2.5">
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${isWindow ? "bg-sky-400" : "bg-amber-400"}`} />
          <span className={`text-xs font-semibold ${isWindow ? "text-sky-400" : "text-amber-400"} uppercase tracking-wider`}>
            {isWindow ? "Fenster" : "Tür"} · {def.label}
          </span>
        </div>
        <button onClick={() => onDelete(el.id)} className="text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 p-1 rounded transition-colors">
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2 mb-2.5">
        <div className="bg-slate-800/60 rounded-lg p-2">
          <p className="text-[10px] text-slate-500 mb-0.5">Wand</p>
          <p className="text-xs font-semibold text-slate-200">{wallLabels[el.wall]}</p>
        </div>
        <div className="bg-slate-800/60 rounded-lg p-2">
          <p className="text-[10px] text-slate-500 mb-0.5">Position</p>
          <p className="text-xs font-semibold text-slate-200 font-mono">{el.pos?.toFixed(2) ?? "0.00"} m</p>
        </div>
        <div className="bg-slate-800/60 rounded-lg p-2">
          <p className="text-[10px] text-slate-500 mb-0.5">Breite</p>
          <p className="text-xs font-semibold font-mono" style={{ color: isWindow ? "#38bdf8" : "#f59e0b" }}>{el.width_mm ?? def.width_mm} mm</p>
        </div>
        <div className="bg-slate-800/60 rounded-lg p-2">
          <p className="text-[10px] text-slate-500 mb-0.5">Höhe</p>
          <p className="text-xs font-semibold font-mono" style={{ color: isWindow ? "#38bdf8" : "#f59e0b" }}>{el.height_mm ?? def.height_mm} mm</p>
        </div>
      </div>
      {!isWindow && (
        <div className="mb-2.5 space-y-2">
          <p className="text-[10px] text-slate-500 uppercase tracking-wider">Öffnungsrichtung</p>
          <div className="grid grid-cols-2 gap-1">
            {[["inward","Nach innen"],["outward","Nach außen"]].map(([v, l]) => (
              <button key={v} onClick={() => onUpdate(el.id, { open_direction: v })}
                className={`px-2 py-1.5 rounded-lg text-[11px] border transition-all font-medium ${openDir===v ? "bg-amber-500/20 border-amber-500/50 text-amber-200" : "border-slate-700/40 text-slate-400 hover:border-slate-600 hover:text-slate-300"}`}>{l}</button>
            ))}
          </div>
          <p className="text-[10px] text-slate-500 uppercase tracking-wider">Anschlag</p>
          <div className="grid grid-cols-2 gap-1">
            {[["left","Links"],["right","Rechts"]].map(([v, l]) => (
              <button key={v} onClick={() => onUpdate(el.id, { hinge_side: v })}
                className={`px-2 py-1.5 rounded-lg text-[11px] border transition-all font-medium ${hinge===v ? "bg-amber-500/20 border-amber-500/50 text-amber-200" : "border-slate-700/40 text-slate-400 hover:border-slate-600 hover:text-slate-300"}`}>{l}</button>
            ))}
          </div>
        </div>
      )}
      <div>
        <p className="text-[10px] text-slate-500 mb-1.5">Typ wechseln</p>
        <div className="grid grid-cols-2 gap-1">
          {types.map((t) => (
            <button key={t.key} onClick={() => onUpdate(el.id, { type: t.key, width_mm: t.width_mm, height_mm: t.height_mm })}
              className={`text-left px-2 py-1.5 rounded-lg text-[11px] border transition-all ${el.type===t.key ? (isWindow ? "bg-sky-500/20 border-sky-500/50 text-sky-200" : "bg-amber-500/20 border-amber-500/50 text-amber-200") : "border-slate-700/40 text-slate-400 hover:border-slate-600 hover:text-slate-300"}`}>
              <div className="font-medium">{t.label}</div>
              <div className="text-[10px] opacity-60">{t.width_mm}×{t.height_mm} mm</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Wall hit zones for placement ──────────────────────────────────────────────
function getWallHitZones(ox, oy, drawL, drawW, wallT) {
  const HIT = wallT + 12;
  return {
    top:    { x: ox,                   y: oy - 6,               width: drawL, height: HIT },
    bottom: { x: ox,                   y: oy + drawW - HIT + 6, width: drawL, height: HIT },
    left:   { x: ox - 6,               y: oy,                   width: HIT,   height: drawW },
    right:  { x: ox + drawL - HIT + 6, y: oy,                   width: HIT,   height: drawW },
  };
}

function svgToWallPos(wallId, svgX, svgY, ox, oy, drawL, drawW, scale) {
  if (wallId === "top" || wallId === "bottom") return (svgX - ox) / scale;
  return (svgY - oy) / scale;
}

// ══ Main Component ════════════════════════════════════════════════════════════
export default function InteractiveFloorplan({
  config, elements, selectedId, mode,
  onPlace, onSelect, onMove, onDeselect,
  onUpdateElement, onDeleteElement,
  modules = [],
}) {
  const svgRef = useRef(null);
  const [dragging, setDragging]     = useState(null);
  const [hoverWall, setHoverWall]   = useState(null);
  const [hoverPos, setHoverPos]     = useState(null);
  const [hoverValid, setHoverValid] = useState(true);
  const [hoverError, setHoverError] = useState(null);
  const [showDims, setShowDims]     = useState(true);

  // ── Compute overall bounding box from modules ─────────────────────────────
  const bbox = useMemo(() => getBoundingBox(modules), [modules]);
  const totalL = bbox.maxX - bbox.minX;
  const totalW = bbox.maxY - bbox.minY;

  const scale  = Math.min((SVG_W - PAD * 2) / Math.max(totalL, 1), (SVG_H - PAD * 2) / Math.max(totalW, 1), 90);
  const drawL  = totalL * scale;
  const drawW  = totalW * scale;
  const ox     = (SVG_W - drawL) / 2;
  const oy     = (SVG_H - drawW) / 2;
  const wallT  = Math.max(6, scale * 0.13);

  // Pre-compute per-module SVG rectangles
  const moduleRects = useMemo(() => modules.map((m, idx) => {
    const def  = getModuleDef(m);
    const mxM  = m.gx * GRID_UNIT - bbox.minX;
    const myM  = m.gy * GRID_UNIT - bbox.minY;
    const mx   = ox + mxM * scale;
    const my   = oy + myM * scale;
    const mw   = def.length * scale;
    const mh   = def.width  * scale;
    const color = MODULE_COLORS[idx % MODULE_COLORS.length];
    return { m, def, mx, my, mw, mh, color, idx };
  }), [modules, ox, oy, scale, bbox]);

  const ralColor  = getRalColor(config.exterior_color);
  const wallColor = WALL_PATTERNS[config.wall_material] ?? (ralColor?.hex || "#475569");
  const floorFill = FLOOR_FILL[config.floor_material] || "#0e1520";

  const hitZones = getWallHitZones(ox, oy, drawL, drawW, wallT);

  // Inner wall partitions across full span
  const innerWallCount = Math.min(config.inner_walls_count || 0, 8);
  const partitionXs = useMemo(() => {
    if (!innerWallCount) return [];
    const inner = drawL - wallT * 2;
    const spacing = inner / (innerWallCount + 1);
    return Array.from({ length: innerWallCount }, (_, i) => ox + wallT + spacing * (i + 1));
  }, [innerWallCount, drawL, wallT, ox]);

  function getSvgCoords(e) {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    const cy = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: (cx - rect.left) * SVG_W / rect.width, y: (cy - rect.top) * SVG_H / rect.height };
  }

  function getHitWall(svgX, svgY) {
    for (const [wallId, z] of Object.entries(hitZones))
      if (svgX >= z.x && svgX <= z.x+z.width && svgY >= z.y && svgY <= z.y+z.height) return wallId;
    return null;
  }

  const handleMouseMove = useCallback((e) => {
    const { x, y } = getSvgCoords(e);
    if (dragging) {
      const el = elements.find(el => el.id === dragging.elId);
      if (!el) return;
      const raw = svgToWallPos(el.wall, x, y, ox, oy, drawL, drawW, scale);
      setDragging(d => ({ ...d, currentPosM: clampedPos(el, raw, totalL, totalW) }));
      onMove(dragging.elId, raw);
      return;
    }
    if (mode) {
      const wall = getHitWall(x, y);
      setHoverWall(wall);
      if (wall) {
        const raw = svgToWallPos(wall, x, y, ox, oy, drawL, drawW, scale);
        const clamped = clampedPos({ kind: mode.kind, type: mode.type, wall }, raw, totalL, totalW);
        // Use enhanced validation with module boundaries
        const err = validatePlacement({ kind: mode.kind, type: mode.type, wall, pos: clamped }, elements, totalL, totalW, null, modules, moduleRects);
        setHoverPos(clamped);
        setHoverValid(!err);
        setHoverError(err);
      } else {
        setHoverPos(null); setHoverValid(true); setHoverError(null);
      }
    }
  }, [dragging, mode, elements, ox, oy, drawL, drawW, scale, totalL, totalW]);

  const handleMouseUp = useCallback(() => { if (dragging) setDragging(null); }, [dragging]);
  const handleMouseLeave = useCallback(() => {
    setHoverWall(null); setHoverPos(null); setHoverValid(true); setHoverError(null);
    if (dragging) setDragging(null);
  }, [dragging]);

  const handleWallClick = useCallback((e, wallId) => {
    if (!mode) return;
    const { x, y } = getSvgCoords(e);
    const pos = svgToWallPos(wallId, x, y, ox, oy, drawL, drawW, scale);
    // Pass modules + moduleRects for strict hierarchy validation
    onPlace(wallId, pos, modules, moduleRects);
    setHoverWall(null); setHoverPos(null);
  }, [mode, ox, oy, drawL, drawW, scale, onPlace, modules, moduleRects]);

  const handleDragStart = useCallback((e, elId) => {
    if (mode) return;
    e.preventDefault();
    const el = elements.find(el => el.id === elId);
    if (!el) return;
    setDragging({ elId, currentPosM: el.pos });
    onSelect(elId);
  }, [mode, elements, onSelect]);

  useEffect(() => {
    window.addEventListener("mouseup", handleMouseUp);
    return () => window.removeEventListener("mouseup", handleMouseUp);
  }, [handleMouseUp]);

  const selectedEl = elements.find(e => e.id === selectedId);
  const draggingGuide = dragging ? { el: elements.find(e => e.id === dragging.elId), posM: dragging.currentPosM } : null;

  const validationResult = useMemo(() => {
    const elv = elements.map(el => ({
      ...el, position: el.pos,
      width: ((el.width_mm ?? (el.kind === "window" ? getWindowType(el.type) : getDoorType(el.type)).width_mm) / 1000),
    }));
    return validateFloorplanElements(config, elv);
  }, [elements, config]);

  // x-positions for dimension chains (partitions + outer)
  const allXPositions = [ox + wallT, ...partitionXs, ox + wallT + (drawL - wallT * 2)];

  return (
    <div className="space-y-3">
      {/* Toolbar row */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Grundrissplan</span>
          {elements.length > 0 && (
            <span className="text-[10px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded-full">
              {elements.length} Element{elements.length !== 1 ? "e" : ""}
            </span>
          )}
          {mode && (
            <span className="text-[10px] text-amber-400 font-medium flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse inline-block" />
              Platzierungsmodus
            </span>
          )}
          {elements.length > 0 && <CollisionStatusIndicator validationResult={validationResult} />}
        </div>
        <div className="flex items-center gap-2">
          {/* Module legend */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {moduleRects.map(({ m, def, color, idx }) => (
              <span key={m.id} className="text-[9px] font-mono px-1.5 py-0.5 rounded border"
                style={{ borderColor: color + "60", color, background: color + "18" }}>
                M{idx + 1} {def.length}m
              </span>
            ))}
          </div>
          <button onClick={() => setShowDims(v => !v)}
            className={`text-[10px] px-2 py-0.5 rounded border transition-colors font-medium ${showDims ? "bg-amber-400/15 text-amber-300 border-amber-500/30" : "text-slate-500 border-slate-700 hover:text-slate-300"}`}>
            Maße
          </button>
        </div>
      </div>

      {elements.length > 0 && <CollisionWarnings validationResult={validationResult} />}

      {/* SVG canvas */}
      <svg ref={svgRef} viewBox={`0 0 ${SVG_W} ${SVG_H}`} className="w-full rounded-xl"
        style={{ cursor: mode ? "crosshair" : dragging ? "grabbing" : "default", background: "#060c18" }}
        onMouseMove={handleMouseMove} onMouseLeave={handleMouseLeave}
        onClick={() => { if (!mode) onDeselect(); }}>
        <defs>
          <DimArrowDefs />
          {/* Floor texture per module */}
          <pattern id="ifFloor" patternUnits="userSpaceOnUse" width="20" height="20">
            {config.floor_material === "fliesen"
              ? <><rect width="20" height="20" fill={floorFill} /><path d="M0,10 H20 M10,0 V20" stroke="#1e293b" strokeWidth="0.5" opacity="0.5" /></>
              : config.floor_material === "vinyl"
              ? <><rect width="20" height="20" fill={floorFill} /><path d="M0,10 H20" stroke="#2d2a70" strokeWidth="0.7" opacity="0.5" /></>
              : <rect width="20" height="20" fill={floorFill} />
            }
          </pattern>
          {/* Wall hatch */}
          <pattern id="wallHatch" patternUnits="userSpaceOnUse" width="4" height="4">
            <rect width="4" height="4" fill={wallColor} />
            <line x1="0" y1="4" x2="4" y2="0" stroke="#ffffff10" strokeWidth="0.6" />
          </pattern>
          {/* 0.5m grid */}
          <pattern id="gridPat" patternUnits="userSpaceOnUse" width={scale * 0.5} height={scale * 0.5}>
            <path d={`M ${scale*0.5} 0 L 0 0 0 ${scale*0.5}`} fill="none" stroke="#1a2535" strokeWidth="0.4" />
          </pattern>
        </defs>

        <rect width={SVG_W} height={SVG_H} fill="#060c18" />

        {/* ── Per-module rendering ────────────────────────────────────── */}
        {moduleRects.map(({ m, def, mx, my, mw, mh, color, idx }) => {
          const innerMx = mx + wallT;
          const innerMy = my + wallT;
          const innerMw = mw - wallT * 2;
          const innerMh = mh - wallT * 2;
          const area = (def.length * def.width).toFixed(1);
          const cx = mx + mw / 2;
          const cy = my + mh / 2;
          return (
            <g key={m.id}>
              {/* Grid inside module */}
              <rect x={innerMx} y={innerMy} width={innerMw} height={innerMh} fill="url(#gridPat)" opacity={0.6} />
              {/* Floor texture */}
              <rect x={innerMx} y={innerMy} width={innerMw} height={innerMh} fill="url(#ifFloor)" />
              {/* Module tint overlay */}
              <rect x={innerMx} y={innerMy} width={innerMw} height={innerMh} fill={color} fillOpacity={0.06} />

              {/* Walls — each module has its own solid outer wall */}
              {/* Top */}
              <rect x={mx} y={my} width={mw} height={wallT} fill="url(#wallHatch)" stroke={color} strokeWidth={0.5} strokeOpacity={0.4} />
              {/* Bottom */}
              <rect x={mx} y={my + mh - wallT} width={mw} height={wallT} fill="url(#wallHatch)" stroke={color} strokeWidth={0.5} strokeOpacity={0.4} />
              {/* Left */}
              <rect x={mx} y={my} width={wallT} height={mh} fill="url(#wallHatch)" stroke={color} strokeWidth={0.5} strokeOpacity={0.4} />
              {/* Right */}
              <rect x={mx + mw - wallT} y={my} width={wallT} height={mh} fill="url(#wallHatch)" stroke={color} strokeWidth={0.5} strokeOpacity={0.4} />

              {/* Module boundary outline */}
              <rect x={mx} y={my} width={mw} height={mh} fill="none" stroke={color} strokeWidth={1.5} opacity={0.55} rx={1} />

              {/* Corner marks */}
              {[[mx,my],[mx+mw-wallT,my],[mx,my+mh-wallT],[mx+mw-wallT,my+mh-wallT]].map(([cx2,cy2],ci) => (
                <rect key={ci} x={cx2} y={cy2} width={wallT} height={wallT} fill="#111d2e" />
              ))}

              {/* Module label */}
              <text x={cx} y={cy - 7} textAnchor="middle"
                fontSize={Math.min(13, innerMw * 0.13)} fill={color}
                fillOpacity={0.8} fontWeight="700" fontFamily="sans-serif">
                M{idx + 1} · {def.length}×{def.width} m
              </text>
              <text x={cx} y={cy + 9} textAnchor="middle"
                fontSize={Math.min(9, innerMw * 0.095)} fill={color}
                fillOpacity={0.5} fontFamily="monospace">{area} m²</text>

              {/* Module ID badge top-left */}
              <rect x={mx + wallT + 3} y={my + wallT + 3} width={24} height={13} rx={3}
                fill={color} fillOpacity={0.2} stroke={color} strokeOpacity={0.5} strokeWidth={0.8} />
              <text x={mx + wallT + 15} y={my + wallT + 12} textAnchor="middle"
                fontSize={8} fill={color} fontWeight="700" fontFamily="monospace">M{idx+1}</text>
            </g>
          );
        })}

        {/* ── Module seam lines (between touching modules) ────────────── */}
        {moduleRects.map(({ mx, my, mw, mh, color }, i) => {
          const rightX = mx + mw;
          const botY   = my + mh;
          const isInner = rightX < ox + drawL - 1;
          const isBotInner = botY < oy + drawW - 1;
          return (
            <g key={`seam-${i}`}>
              {isInner && <line x1={rightX} y1={my} x2={rightX} y2={my + mh}
                stroke="#334155" strokeWidth={2} strokeDasharray="6 3" opacity={0.7} />}
              {isBotInner && <line x1={mx} y1={botY} x2={mx + mw} y2={botY}
                stroke="#334155" strokeWidth={2} strokeDasharray="6 3" opacity={0.7} />}
            </g>
          );
        })}

        {/* ── Inner walls across full span ─────────────────────────────── */}
        {partitionXs.map((px, i) => {
          const gapH = Math.min(50, (drawW - wallT*2) * 0.4);
          const gapY = oy + wallT + ((drawW - wallT*2) - gapH) / 2;
          return (
            <g key={i}>
              <rect x={px - wallT/2} y={oy + wallT} width={wallT} height={gapY - oy - wallT} fill="#1e2d3d" stroke="#475569" strokeWidth={0.4} />
              <line x1={px - wallT/2} y1={gapY} x2={px - wallT/2} y2={gapY + gapH} stroke="#f59e0b" strokeWidth={1.5} />
              <path d={`M${px - wallT/2},${gapY} A${gapH},${gapH} 0 0,0 ${px - wallT/2 + gapH},${gapY + gapH}`}
                fill="none" stroke="#f59e0b" strokeWidth={0.9} strokeDasharray="3 2" opacity={0.5} />
              <rect x={px - wallT/2} y={gapY + gapH} width={wallT} height={oy + drawW - wallT - gapY - gapH} fill="#1e2d3d" stroke="#475569" strokeWidth={0.4} />
            </g>
          );
        })}

        {/* ── Wall hit zones for element placement ─────────────────────── */}
        {Object.entries(hitZones).map(([wallId, z]) => {
          const isH = mode && hoverWall === wallId;
          const hc  = mode?.kind === "window" ? "#38bdf8" : "#f59e0b";
          return (
            <rect key={wallId} x={z.x} y={z.y} width={z.width} height={z.height}
              fill={isH ? hc : "transparent"} fillOpacity={isH ? 0.1 : 0}
              stroke={isH ? hc : "none"} strokeWidth={1} strokeOpacity={0.4}
              style={{ cursor: mode ? "crosshair" : "default" }}
              onClick={(e) => handleWallClick(e, wallId)} />
          );
        })}

        {/* ── Placed elements ───────────────────────────────────────────── */}
        {elements.map((el) =>
          el.kind === "window"
            ? <WindowShape key={el.id} el={el} ox={ox} oy={oy} drawL={drawL} drawW={drawW} wallT={wallT} scale={scale} selected={selectedId===el.id} onClick={onSelect} onDragStart={handleDragStart} />
            : <DoorShape   key={el.id} el={el} ox={ox} oy={oy} drawL={drawL} drawW={drawW} wallT={wallT} scale={scale} selected={selectedId===el.id} onClick={onSelect} onDragStart={handleDragStart} floorFill={floorFill} />
        )}

        {/* ── Ghost + snaps + dims ──────────────────────────────────────── */}
        <GhostPreview mode={mode} hoverWall={hoverWall} hoverPos={hoverPos} hoverValid={hoverValid}
          ox={ox} oy={oy} drawL={drawL} drawW={drawW} wallT={wallT} scale={scale} />

        <SnapGuides dragging={draggingGuide} hoverWall={hoverWall} hoverPos={hoverPos}
          hoverValid={hoverValid} hoverError={hoverError} mode={mode}
          ox={ox} oy={oy} drawL={drawL} drawW={drawW} wallT={wallT} scale={scale} realL={totalL} realW={totalW} />

        {showDims && (
          <DimensionChains ox={ox} oy={oy} drawL={drawL} drawW={drawW} wallT={wallT} scale={scale}
            realL={totalL} realW={totalW} elements={elements}
            innerWallCount={innerWallCount} allXPositions={allXPositions} />
        )}

        {/* ── 1 m scale bar ─────────────────────────────────────────────── */}
        <g opacity={0.4}>
          <rect x={ox} y={oy + drawW + 50} width={scale} height={2.5} fill="#475569" />
          <text x={ox + scale/2} y={oy + drawW + 62} textAnchor="middle" fontSize={8} fill="#64748b" fontFamily="monospace">1 m</text>
        </g>

        {/* ── North indicator ───────────────────────────────────────────── */}
        <g opacity={0.35}>
          <text x={SVG_W - 22} y={oy + 14} textAnchor="middle" fontSize={9} fill="#94a3b8">N</text>
          <line x1={SVG_W-22} y1={oy+17} x2={SVG_W-22} y2={oy+28} stroke="#94a3b8" strokeWidth={1} />
          <polygon points={`${SVG_W-22},${oy+17} ${SVG_W-25},${oy+25} ${SVG_W-19},${oy+25}`} fill="#94a3b8" />
        </g>

        {/* ── Overall dimensions ────────────────────────────────────────── */}
        <line x1={ox} y1={oy + drawW + 28} x2={ox + drawL} y2={oy + drawW + 28} stroke="#475569" strokeWidth={0.8} />
        <line x1={ox} y1={oy + drawW + 24} x2={ox} y2={oy + drawW + 32} stroke="#475569" strokeWidth={0.8} />
        <line x1={ox+drawL} y1={oy + drawW + 24} x2={ox+drawL} y2={oy + drawW + 32} stroke="#475569" strokeWidth={0.8} />
        <text x={ox + drawL/2} y={oy + drawW + 43} textAnchor="middle" fontSize={10} fill="#94a3b8" fontFamily="monospace" fontWeight="600">{totalL.toFixed(2)} m</text>

        <line x1={ox - 28} y1={oy} x2={ox - 28} y2={oy + drawW} stroke="#475569" strokeWidth={0.8} />
        <line x1={ox - 24} y1={oy} x2={ox - 32} y2={oy} stroke="#475569" strokeWidth={0.8} />
        <line x1={ox - 24} y1={oy+drawW} x2={ox - 32} y2={oy+drawW} stroke="#475569" strokeWidth={0.8} />
        <text x={ox - 42} y={oy + drawW/2} textAnchor="middle" fontSize={10} fill="#94a3b8" fontFamily="monospace" fontWeight="600"
          transform={`rotate(-90, ${ox-42}, ${oy+drawW/2})`}>{totalW.toFixed(2)} m</text>
      </svg>

      {/* Element inspector */}
      {selectedEl && <ElementInspector el={selectedEl} onUpdate={onUpdateElement} onDelete={onDeleteElement} />}
    </div>
  );
}