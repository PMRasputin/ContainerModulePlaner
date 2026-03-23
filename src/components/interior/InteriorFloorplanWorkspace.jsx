import React, { useRef, useState, useCallback, useMemo } from "react";
import { Trash2, MousePointer } from "lucide-react";
import { FLOOR_MATERIALS, WALL_CONSTRUCTIONS, ROOM_LAYOUTS, getInteriorDimensions } from "./interiorCalculator";
import { getBoundingBox, getModuleDef, GRID_UNIT } from "@/hooks/useModuleLayout";
import { snapToGrid } from "@/lib/floorplanConstraints";
import FloorplanValidator from "@/components/floorplan/FloorplanValidator";

const SVG_W = 680;
const SVG_H = 420;
const PAD   = 56;

// Interior element type definitions
export const INTERIOR_ELEMENTS = {
  // Walls
  inner_wall: { kind: "inner_wall", label: "Innenwand", color: "#94a3b8", cost: 180 },
  // Electro
  socket:     { kind: "electric",   label: "Steckdose",    icon: "⚡", color: "#f59e0b", cost: 85  },
  switch:     { kind: "electric",   label: "Schalter",     icon: "◻",  color: "#fbbf24", cost: 45  },
  led_point:  { kind: "electric",   label: "LED-Punkt",    icon: "●",  color: "#fde68a", cost: 120 },
  network:    { kind: "electric",   label: "Netzwerk",     icon: "⌘",  color: "#fb923c", cost: 95  },
  // Sanitary
  wc:         { kind: "sanitary",   label: "WC",           icon: "🚽", color: "#38bdf8", cost: 650  },
  sink:       { kind: "sanitary",   label: "Waschbecken",  icon: "🚿", color: "#7dd3fc", cost: 400  },
  shower:     { kind: "sanitary",   label: "Dusche",       icon: "🚿", color: "#0ea5e9", cost: 1200 },
  // Furniture
  desk:       { kind: "furniture",  label: "Schreibtisch", icon: "▬",  color: "#a78bfa", cost: 350 },
  shelf:      { kind: "furniture",  label: "Regal",        icon: "≡",  color: "#c4b5fd", cost: 250 },
  cabinet:    { kind: "furniture",  label: "Schrank",      icon: "▪",  color: "#8b5cf6", cost: 400 },
};

const FLOOR_COLORS = {
  vinyl: "#0f1228", laminat: "#1a0f06", industrial: "#0d1708", tiles: "#0f0f1e", wood_look: "#1a0c05",
};

const KIND_COLOR = {
  inner_wall: "#94a3b8",
  electric:   "#f59e0b",
  sanitary:   "#38bdf8",
  furniture:  "#a78bfa",
};

function getScale(totalL, totalW) {
  return Math.min((SVG_W - PAD * 2) / Math.max(totalL, 1), (SVG_H - PAD * 2) / Math.max(totalW, 1), 80);
}

// Snap to 0.25m grid (stricter than global 0.1m grid)
function snapM(val) { return Math.round(val / 0.25) * 0.25; }

// Enforce placement rules
function enforceConstraints(el, totalL, totalW) {
  const MIN_MARGIN = 0.1; // 10cm from walls
  return {
    ...el,
    px: Math.max(MIN_MARGIN, Math.min(totalL - MIN_MARGIN, snapM(el.px))),
    py: Math.max(MIN_MARGIN, Math.min(totalW - MIN_MARGIN, snapM(el.py)))
  };
}

function svgToModel(svgX, svgY, ox, oy, scale) {
  return { mx: (svgX - ox) / scale, my: (svgY - oy) / scale };
}

function getSvgCoords(e, svgRef) {
  const svg = svgRef.current;
  if (!svg) return { x: 0, y: 0 };
  const rect = svg.getBoundingClientRect();
  const cx = e.touches ? e.touches[0].clientX : e.clientX;
  const cy = e.touches ? e.touches[0].clientY : e.clientY;
  return { x: (cx - rect.left) * SVG_W / rect.width, y: (cy - rect.top) * SVG_H / rect.height };
}

// ── Inner Wall component (horizontal line across room) ──────────────────────
function InnerWallSvg({ el, ox, oy, scale, drawL, wallT, selected, onClick, onDragStart }) {
  const y = oy + el.py * scale;
  const x1 = ox + wallT;
  const x2 = ox + drawL - wallT;
  return (
    <g style={{ cursor: "grab" }}
      onClick={(e) => { e.stopPropagation(); onClick(el.id); }}
      onMouseDown={(e) => { e.stopPropagation(); onDragStart(e, el.id); }}>
      <rect x={x1} y={y - wallT / 2} width={x2 - x1} height={wallT}
        fill="#1e2d3d" stroke="#475569" strokeWidth={0.6} />
      {selected && <rect x={x1 - 2} y={y - wallT / 2 - 2} width={x2 - x1 + 4} height={wallT + 4}
        fill="none" stroke="#94a3b8" strokeWidth={2} strokeDasharray="4 2" rx={1} />}
    </g>
  );
}

// ── Point element (electric / sanitary / furniture) ─────────────────────────
function PointElementSvg({ el, ox, oy, scale, selected, onClick, onDragStart }) {
  const def = INTERIOR_ELEMENTS[el.type];
  if (!def) return null;
  const cx = ox + el.px * scale;
  const cy = oy + el.py * scale;
  const r = 9;
  const color = def.color;
  return (
    <g style={{ cursor: "grab" }}
      onClick={(e) => { e.stopPropagation(); onClick(el.id); }}
      onMouseDown={(e) => { e.stopPropagation(); onDragStart(e, el.id); }}>
      <circle cx={cx} cy={cy} r={r} fill={color} fillOpacity={0.25} stroke={color} strokeWidth={1.5} />
      <text x={cx} y={cy + 4} textAnchor="middle" fontSize={9} fill={color} fontFamily="sans-serif">{def.icon || def.label[0]}</text>
      {selected && <circle cx={cx} cy={cy} r={r + 4} fill="none" stroke={color} strokeWidth={2} strokeDasharray="4 2" />}
    </g>
  );
}

// ── Ghost preview ────────────────────────────────────────────────────────────
function GhostElement({ tool, hoverPos, ox, oy, scale, drawL, wallT, totalL, totalW }) {
  if (!tool || !hoverPos) return null;
  const def = INTERIOR_ELEMENTS[tool];
  if (!def) return null;

  if (def.kind === "inner_wall") {
    const y = oy + Math.max(0.25, Math.min(totalW - 0.25, snapM(hoverPos.my))) * scale;
    return (
      <rect x={ox + wallT} y={y - wallT / 2} width={drawL - wallT * 2} height={wallT}
        fill="#94a3b8" fillOpacity={0.2} stroke="#94a3b8" strokeWidth={1.5} strokeDasharray="5 3" pointerEvents="none" />
    );
  }
  const cx = ox + Math.max(0.2, Math.min(totalL - 0.2, snapM(hoverPos.mx))) * scale;
  const cy = oy + Math.max(0.2, Math.min(totalW - 0.2, snapM(hoverPos.my))) * scale;
  return (
    <circle cx={cx} cy={cy} r={9} fill={def.color} fillOpacity={0.3} stroke={def.color} strokeWidth={1.5} strokeDasharray="4 2" pointerEvents="none" />
  );
}

// ── Room label ───────────────────────────────────────────────────────────────
function RoomLabels({ config, ox, oy, scale, drawL, drawW, wallT }) {
  const layout = ROOM_LAYOUTS[config.room_layout];
  if (!layout) return null;
  const dims = getInteriorDimensions(config);
  const splits = layout.splits || [];
  const labels = (ROOM_LABELS_MAP[config.room_layout] || []);
  const sections = splits.length === 0
    ? [{ x: ox + wallT, w: drawL - wallT * 2, label: labels[0] || "Raum" }]
    : splits.map((s, i) => {
      const prevS = i === 0 ? 0 : splits[i - 1];
      const x1 = ox + wallT + prevS * (drawL - wallT * 2);
      const x2 = ox + wallT + s * (drawL - wallT * 2);
      return { x: x1, w: x2 - x1, label: labels[i] || `Raum ${i + 1}` };
    }).concat([{
      x: ox + wallT + splits[splits.length - 1] * (drawL - wallT * 2),
      w: (1 - splits[splits.length - 1]) * (drawL - wallT * 2),
      label: labels[splits.length] || `Raum ${splits.length + 1}`,
    }]);
  return (
    <g opacity={0.25}>
      {sections.map((s, i) => (
        <text key={i} x={s.x + s.w / 2} y={oy + drawW / 2}
          textAnchor="middle" fontSize={9} fill="#64748b" fontFamily="sans-serif" fontStyle="italic">
          {s.label}
        </text>
      ))}
    </g>
  );
}

const ROOM_LABELS_MAP = {
  open: ["Hauptraum"], two_rooms: ["Bereich 1", "Bereich 2"],
  three_rooms: ["Bereich 1", "Bereich 2", "Bereich 3"],
  office: ["Büro", "Besprechung"], technical: ["Hauptraum", "Technik"], sanitary: ["Hauptraum", "Sanitär"],
};

// ── Main component ────────────────────────────────────────────────────────────
export default function InteriorFloorplanWorkspace({
  config,          // mergedInteriorConfig
  interiorElements, setInteriorElements,
  modules,
  activeTool, setActiveTool,
}) {
  const svgRef = useRef(null);
  const [selectedId, setSelectedId] = useState(null);
  const [dragging, setDragging] = useState(null);
  const [hoverPos, setHoverPos] = useState(null);

  // ── Compute layout from modules ──────────────────────────────────────────
  const { totalL, totalW } = useMemo(() => {
    if (modules && modules.length > 0) {
      const bbox = getBoundingBox(modules);
      return { totalL: bbox.maxX - bbox.minX, totalW: bbox.maxY - bbox.minY };
    }
    const dims = getInteriorDimensions(config);
    return { totalL: dims.length, totalW: dims.width };
  }, [modules, config]);

  const scale = getScale(totalL, totalW);
  const drawL = totalL * scale;
  const drawW = totalW * scale;
  const ox = (SVG_W - drawL) / 2;
  const oy = (SVG_H - drawW) / 2;
  const wallT = Math.max(6, scale * 0.13);
  const floorFill = FLOOR_COLORS[config.floor_material] || "#0e1520";

  // ── Layout walls from config ─────────────────────────────────────────────
  const layoutWalls = useMemo(() => {
    const layout = ROOM_LAYOUTS[config.room_layout];
    if (!layout) return [];
    return (layout.splits || []).map((s, i) => ({
      id: `layout_wall_${i}`,
      kind: "layout_wall",
      py: totalW * s,
      isLayout: true,
    }));
  }, [config.room_layout, totalW]);

  // ── Mouse handling ───────────────────────────────────────────────────────
  const handleMouseMove = useCallback((e) => {
    const { x, y } = getSvgCoords(e, svgRef);
    const { mx, my } = svgToModel(x, y, ox, oy, scale);
    if (dragging) {
      const candidate = {
        px: Math.max(0.1, Math.min(totalL - 0.1, snapM(mx))),
        py: Math.max(0.1, Math.min(totalW - 0.1, snapM(my))),
      };
      setInteriorElements(prev => prev.map(el =>
        el.id === dragging ? enforceConstraints({ ...el, ...candidate }, totalL, totalW) : el
      ));
      return;
    }
    setHoverPos({ mx, my });
  }, [dragging, ox, oy, scale, totalL, totalW, setInteriorElements]);

  const handleMouseLeave = useCallback(() => {
    setHoverPos(null);
    if (dragging) setDragging(null);
  }, [dragging]);

  const handleMouseUp = useCallback(() => {
    if (dragging) setDragging(null);
  }, [dragging]);

  const handleCanvasClick = useCallback((e) => {
    if (dragging) return;
    if (!activeTool) { setSelectedId(null); return; }
    const { x, y } = getSvgCoords(e, svgRef);
    const { mx, my } = svgToModel(x, y, ox, oy, scale);
    const def = INTERIOR_ELEMENTS[activeTool];
    if (!def) return;

    const candidate = {
      id: Date.now(),
      type: activeTool,
      kind: def.kind,
      px: Math.max(0.1, Math.min(totalL - 0.1, snapM(mx))),
      py: Math.max(0.1, Math.min(totalW - 0.1, snapM(my))),
    };
    
    // Enforce placement constraints
    const newEl = enforceConstraints(candidate, totalL, totalW);
    setInteriorElements(prev => [...prev, newEl]);
  }, [activeTool, dragging, ox, oy, scale, totalL, totalW, setInteriorElements]);

  const handleDragStart = useCallback((e, elId) => {
    if (activeTool) return;
    e.preventDefault();
    setDragging(elId);
    setSelectedId(elId);
  }, [activeTool]);

  const handleDelete = useCallback((id) => {
    setInteriorElements(prev => prev.filter(el => el.id !== id));
    setSelectedId(null);
  }, [setInteriorElements]);

  const selectedEl = interiorElements.find(el => el.id === selectedId);
  const allWalls = [...layoutWalls, ...interiorElements.filter(el => el.kind === "inner_wall")];
  const pointElements = interiorElements.filter(el => el.kind !== "inner_wall");

  const handleCleanup = useCallback((validation) => {
    // Apply validated element positions
    setInteriorElements(validation.elements.map(e => ({
      ...e,
      id: e.id || Date.now(),
      px: e.px || 0.5,
      py: e.py || 0.5,
      kind: e.kind || "furniture"
    })));
  }, [setInteriorElements]);

  return (
    <div className="space-y-2">
      {/* Validator */}
      <FloorplanValidator
        config={config}
        elements={interiorElements}
        walls={[]}
        modules={modules}
        onCleanup={handleCleanup}
      />

      {/* Toolbar row */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          {activeTool ? (
            <>
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse inline-block" />
              <span className="text-amber-400 font-medium">
                {INTERIOR_ELEMENTS[activeTool]?.label} platzieren — Klick auf Grundriss
              </span>
              <button onClick={() => setActiveTool(null)}
                className="ml-2 text-slate-500 hover:text-slate-300 border border-slate-700 rounded px-2 py-0.5">
                ✕ Abbrechen
              </button>
            </>
          ) : (
            <>
              <MousePointer className="w-3.5 h-3.5" />
              <span>Werkzeug wählen oder Element auswählen</span>
            </>
          )}
        </div>
        <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
          <span>{interiorElements.length} El.</span>
          <span>·</span>
          <span>{totalL.toFixed(2)}×{totalW.toFixed(2)} m</span>
        </div>
      </div>

      {/* SVG canvas */}
      <svg ref={svgRef} viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        className="w-full rounded-xl border border-slate-700/40"
        style={{ cursor: activeTool ? "crosshair" : dragging ? "grabbing" : "default", background: "#060c18" }}
        onMouseMove={handleMouseMove} onMouseLeave={handleMouseLeave} onMouseUp={handleMouseUp}
        onClick={handleCanvasClick}>

        <defs>
          <pattern id="ifGrid" patternUnits="userSpaceOnUse" width={scale * 0.5} height={scale * 0.5}>
            <path d={`M ${scale * 0.5} 0 L 0 0 0 ${scale * 0.5}`} fill="none" stroke="#1a2535" strokeWidth="0.4" />
          </pattern>
          {config.floor_material === "tiles" && (
            <pattern id="tilesFloor" patternUnits="userSpaceOnUse" width="18" height="18">
              <rect width="18" height="18" fill={floorFill} />
              <path d="M0,9 H18 M9,0 V18" stroke="#1e293b" strokeWidth="0.5" opacity="0.5" />
            </pattern>
          )}
        </defs>

        {/* Background */}
        <rect width={SVG_W} height={SVG_H} fill="#060c18" />

        {/* Floor */}
        <rect x={ox + wallT} y={oy + wallT} width={drawL - wallT * 2} height={drawW - wallT * 2}
          fill={config.floor_material === "tiles" ? "url(#tilesFloor)" : floorFill} />
        {/* Grid overlay */}
        <rect x={ox + wallT} y={oy + wallT} width={drawL - wallT * 2} height={drawW - wallT * 2}
          fill="url(#ifGrid)" opacity={0.5} />

        {/* Outer walls */}
        {["top","bottom","left","right"].map(side => {
          const rects = {
            top:    [ox, oy, drawL, wallT],
            bottom: [ox, oy + drawW - wallT, drawL, wallT],
            left:   [ox, oy, wallT, drawW],
            right:  [ox + drawL - wallT, oy, wallT, drawW],
          };
          const [rx, ry, rw, rh] = rects[side];
          return <rect key={side} x={rx} y={ry} width={rw} height={rh} fill="#1e2d3d" stroke="#475569" strokeWidth={0.6} />;
        })}
        {/* Border outline */}
        <rect x={ox} y={oy} width={drawL} height={drawW} fill="none" stroke="#475569" strokeWidth={1.5} rx={1} />

        {/* Room labels from layout */}
        <RoomLabels config={config} ox={ox} oy={oy} scale={scale} drawL={drawL} drawW={drawW} wallT={wallT} />

        {/* Layout walls (from room_layout config) */}
        {layoutWalls.map(w => (
          <InnerWallSvg key={w.id} el={w} ox={ox} oy={oy} scale={scale} drawL={drawL} wallT={wallT}
            selected={false} onClick={() => {}} onDragStart={() => {}} />
        ))}

        {/* User-placed interior walls */}
        {interiorElements.filter(el => el.kind === "inner_wall").map(el => (
          <InnerWallSvg key={el.id} el={el} ox={ox} oy={oy} scale={scale} drawL={drawL} wallT={wallT}
            selected={selectedId === el.id} onClick={setSelectedId} onDragStart={handleDragStart} />
        ))}

        {/* Point elements */}
        {pointElements.map(el => (
          <PointElementSvg key={el.id} el={el} ox={ox} oy={oy} scale={scale}
            selected={selectedId === el.id} onClick={setSelectedId} onDragStart={handleDragStart} />
        ))}

        {/* Ghost preview */}
        <GhostElement tool={activeTool} hoverPos={hoverPos} ox={ox} oy={oy} scale={scale}
          drawL={drawL} wallT={wallT} totalL={totalL} totalW={totalW} />

        {/* Dimensions */}
        <line x1={ox} y1={oy + drawW + 22} x2={ox + drawL} y2={oy + drawW + 22} stroke="#475569" strokeWidth={0.7} />
        <text x={ox + drawL / 2} y={oy + drawW + 36} textAnchor="middle" fontSize={9} fill="#94a3b8" fontFamily="monospace" fontWeight="600">
          {totalL.toFixed(2)} m
        </text>
        <line x1={ox - 22} y1={oy} x2={ox - 22} y2={oy + drawW} stroke="#475569" strokeWidth={0.7} />
        <text x={ox - 34} y={oy + drawW / 2} textAnchor="middle" fontSize={9} fill="#94a3b8" fontFamily="monospace" fontWeight="600"
          transform={`rotate(-90, ${ox - 34}, ${oy + drawW / 2})`}>{totalW.toFixed(2)} m</text>

        {/* Scale bar */}
        <g opacity={0.4}>
          <rect x={ox} y={oy + drawW + 44} width={scale} height={2} fill="#475569" />
          <text x={ox + scale / 2} y={oy + drawW + 54} textAnchor="middle" fontSize={7} fill="#64748b" fontFamily="monospace">1 m</text>
        </g>
      </svg>

      {/* Selected element inspector */}
      {selectedEl && (
        <div className="bg-slate-900 border border-slate-700/50 rounded-xl p-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-3 h-3 rounded-full" style={{ background: KIND_COLOR[selectedEl.kind] || "#94a3b8" }} />
            <div>
              <p className="text-xs font-semibold text-slate-200">{INTERIOR_ELEMENTS[selectedEl.type]?.label}</p>
              <p className="text-[10px] text-slate-500 font-mono">
                x: {selectedEl.px?.toFixed(2) ?? "—"} m · y: {selectedEl.py?.toFixed(2) ?? "—"} m
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">
              {INTERIOR_ELEMENTS[selectedEl.type]?.cost
                ? `€${INTERIOR_ELEMENTS[selectedEl.type].cost.toLocaleString("de-DE")}`
                : ""}
            </span>
            <button onClick={() => handleDelete(selectedEl.id)}
              className="text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 p-1.5 rounded-lg transition-colors">
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}