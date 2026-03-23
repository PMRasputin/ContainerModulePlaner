import React, { useRef, useState, useCallback, useMemo } from "react";
import { Trash2, MousePointer, Minus, Zap, Droplets, Sofa, DoorOpen, Box } from "lucide-react";
import { getBoundingBox, GRID_UNIT } from "@/hooks/useModuleLayout";
import { getInteriorDimensions, ROOM_LAYOUTS, FLOOR_MATERIALS } from "./interiorCalculator";
import Interior3DView from "@/components/views/Interior3DView";
import WallsCostSummary from "./WallsCostSummary";
import InteriorCostBreakdown from "./InteriorCostBreakdown";

// ── Tool categories ───────────────────────────────────────────────────────────
const TOOL_CATEGORIES = [
  { id: "select",    label: "Auswählen",  icon: MousePointer, color: "#94a3b8" },
  { id: "wall",      label: "Innenwände", icon: Minus,        color: "#a78bfa" },
  { id: "opening",   label: "Öffnungen",  icon: DoorOpen,     color: "#fb923c" },
  { id: "electric",  label: "Elektro",    icon: Zap,          color: "#fbbf24" },
  { id: "sanitary",  label: "Sanitär",    icon: Droplets,     color: "#38bdf8" },
  { id: "furniture", label: "Möbel",      icon: Sofa,         color: "#a78bfa" },
];

// ── Tool items per category ───────────────────────────────────────────────────
const TOOL_ITEMS = {
  wall:     [{ id: "inner_wall",   kind: "inner_wall", label: "Innenwand",    icon: "━",  color: "#94a3b8", cost: 180 }],
  opening:  [
    { id: "door_single", kind: "opening", label: "Einzeltür",    icon: "🚪", color: "#fb923c", cost: 450 },
    { id: "window_std",  kind: "opening", label: "Standardfenster", icon: "⬜", color: "#7dd3fc", cost: 380 },
  ],
  electric: [
    { id: "socket",   kind: "electric", label: "Steckdose",  icon: "⚡", color: "#f59e0b", cost: 85  },
    { id: "switch",   kind: "electric", label: "Schalter",   icon: "◻",  color: "#fbbf24", cost: 45  },
    { id: "led_point",kind: "electric", label: "LED-Punkt",  icon: "●",  color: "#fde68a", cost: 120 },
    { id: "network",  kind: "electric", label: "Netzwerk",   icon: "⌘",  color: "#fb923c", cost: 95  },
  ],
  sanitary: [
    { id: "wc",    kind: "sanitary", label: "WC",           icon: "🚽", color: "#38bdf8", cost: 650  },
    { id: "sink",  kind: "sanitary", label: "Waschbecken",  icon: "🚿", color: "#7dd3fc", cost: 400  },
    { id: "shower",kind: "sanitary", label: "Dusche",       icon: "🚿", color: "#0ea5e9", cost: 1200 },
  ],
  furniture: [
    { id: "desk",    kind: "furniture", label: "Schreibtisch", icon: "▬", color: "#a78bfa", cost: 350 },
    { id: "shelf",   kind: "furniture", label: "Regal",        icon: "≡", color: "#c4b5fd", cost: 250 },
    { id: "cabinet", kind: "furniture", label: "Schrank",      icon: "▪", color: "#8b5cf6", cost: 400 },
  ],
};

// flat lookup
const ALL_TOOLS = Object.values(TOOL_ITEMS).flat();
function getTool(id) { return ALL_TOOLS.find(t => t.id === id); }

const SVG_W = 760;
const SVG_H = 480;
const PAD   = 50;

function snapM(v) { return Math.round(v / 0.25) * 0.25; }

function svgCoords(e, ref) {
  const rect = ref.current.getBoundingClientRect();
  const cx = e.touches ? e.touches[0].clientX : e.clientX;
  const cy = e.touches ? e.touches[0].clientY : e.clientY;
  return { x: (cx - rect.left) * SVG_W / rect.width, y: (cy - rect.top) * SVG_H / rect.height };
}

const FLOOR_COLORS = { vinyl: "#0f1228", laminat: "#1a0f06", industrial: "#0d1708", tiles: "#0f0f1e", wood_look: "#1a0c05" };

// ── SVG: inner wall (horizontal line) ────────────────────────────────────────
function InnerWallSvg({ el, ox, oy, scale, drawL, wallT, selected, onClick, onDragStart }) {
  const y = oy + el.py * scale;
  const x1 = ox + wallT, x2 = ox + drawL - wallT;
  return (
    <g style={{ cursor: "grab" }} onClick={e => { e.stopPropagation(); onClick(el.id); }}
      onMouseDown={e => { e.stopPropagation(); onDragStart(e, el.id); }}>
      <rect x={x1} y={y - wallT / 2} width={x2 - x1} height={wallT}
        fill="#1e2d3d" stroke="#7c3aed" strokeWidth={selected ? 2 : 1} />
      {selected && <rect x={x1 - 2} y={y - wallT / 2 - 2} width={x2 - x1 + 4} height={wallT + 4}
        fill="none" stroke="#a78bfa" strokeWidth={1.5} strokeDasharray="4 2" rx={1} />}
    </g>
  );
}

// ── SVG: point element (electric / sanitary / furniture / opening) ────────────
function PointSvg({ el, ox, oy, scale, selected, onClick, onDragStart }) {
  const def = getTool(el.type);
  if (!def) return null;
  const cx = ox + el.px * scale, cy = oy + el.py * scale;
  const r = el.kind === "furniture" ? 13 : 9;
  return (
    <g style={{ cursor: "grab" }} onClick={e => { e.stopPropagation(); onClick(el.id); }}
      onMouseDown={e => { e.stopPropagation(); onDragStart(e, el.id); }}>
      <circle cx={cx} cy={cy} r={r} fill={def.color} fillOpacity={0.25} stroke={def.color} strokeWidth={selected ? 2 : 1.5} />
      <text x={cx} y={cy + 4} textAnchor="middle" fontSize={9} fill={def.color} fontFamily="sans-serif">{def.icon || def.label[0]}</text>
      {selected && <circle cx={cx} cy={cy} r={r + 4} fill="none" stroke={def.color} strokeWidth={1.5} strokeDasharray="4 2" />}
    </g>
  );
}

// ── Ghost preview ─────────────────────────────────────────────────────────────
function Ghost({ toolId, hover, ox, oy, scale, drawL, wallT, totalL, totalW }) {
  if (!toolId || toolId === "select" || !hover) return null;
  const def = getTool(toolId);
  if (!def) return null;
  if (def.kind === "inner_wall") {
    const y = oy + Math.max(0.25, Math.min(totalW - 0.25, snapM(hover.my))) * scale;
    return <rect x={ox + wallT} y={y - wallT / 2} width={drawL - wallT * 2} height={wallT}
      fill="#94a3b8" fillOpacity={0.2} stroke="#94a3b8" strokeWidth={1.5} strokeDasharray="5 3" pointerEvents="none" />;
  }
  const cx = ox + Math.max(0.2, Math.min(totalL - 0.2, snapM(hover.mx))) * scale;
  const cy = oy + Math.max(0.2, Math.min(totalW - 0.2, snapM(hover.my))) * scale;
  return <circle cx={cx} cy={cy} r={9} fill={def.color} fillOpacity={0.3}
    stroke={def.color} strokeWidth={1.5} strokeDasharray="4 2" pointerEvents="none" />;
}

// ── Module backgrounds ────────────────────────────────────────────────────────
function ModuleRects({ modules, ox, oy, scale, bbox }) {
  return (
    <g>
      {(modules || []).map((m, i) => {
        const type = m.type || m.module_type || "6m";
        const len  = { "3m": 3, "6m": 6, "12m": 12 }[type] || 6;
        const wx   = (m.gx != null ? m.gx * GRID_UNIT : (m.position_x || 0)) - bbox.minX;
        const wy   = (m.gy != null ? m.gy * GRID_UNIT : (m.position_y || 0)) - bbox.minY;
        const x = ox + wx * scale, y = oy + wy * scale;
        const w = len * scale, h = 2.44 * scale;
        return (
          <g key={i}>
            <rect x={x} y={y} width={w} height={h} fill="#0a1628" stroke="#334155" strokeWidth={1} />
            <text x={x + 6} y={y + 14} fontSize={9} fill="#475569" fontFamily="monospace">{type}</text>
          </g>
        );
      })}
    </g>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function InteriorUnifiedWorkspace({ state, modules, elements, walls, onWallsChange, config, placement }) {
  const svgRef = useRef(null);

  const [activeCategory, setActiveCategory] = useState("select");
  const [activeTool, setActiveTool]         = useState(null); // tool id within category
  const [selectedId, setSelectedId]         = useState(null);
  const [dragging, setDragging]             = useState(null);
  const [hover, setHover]                   = useState(null);
  const [view, setView]                     = useState("2d"); // "2d" | "3d"

  const interiorElements   = state.interiorElements;
  const setInteriorElements = state.setInteriorElements;

  // ── Derived dimensions ───────────────────────────────────────────────────
  const { totalL, totalW, bbox } = useMemo(() => {
    if (modules && modules.length > 0) {
      const b = getBoundingBox(modules);
      return { totalL: b.maxX - b.minX, totalW: b.maxY - b.minY, bbox: b };
    }
    const dims = getInteriorDimensions(config);
    return { totalL: dims.length, totalW: dims.width, bbox: { minX: 0, minY: 0, maxX: dims.length, maxY: dims.width } };
  }, [modules, config]);

  const scale = Math.min((SVG_W - PAD * 2) / Math.max(totalL, 1), (SVG_H - PAD * 2) / Math.max(totalW, 1), 80);
  const drawL = totalL * scale, drawW = totalW * scale;
  const ox = (SVG_W - drawL) / 2, oy = (SVG_H - drawW) / 2;
  const wallT = Math.max(6, scale * 0.13);
  const floorFill = FLOOR_COLORS[config?.floor_material] || "#0e1520";

  // ── Coordinate helpers ───────────────────────────────────────────────────
  const svgToModel = (sx, sy) => ({ mx: (sx - ox) / scale, my: (sy - oy) / scale });

  // ── Interaction ──────────────────────────────────────────────────────────
  const handleMouseMove = useCallback((e) => {
    if (!svgRef.current) return;
    const { x, y } = svgCoords(e, svgRef);
    const pos = svgToModel(x, y);
    if (dragging) {
      setInteriorElements(prev => prev.map(el => el.id === dragging
        ? { ...el, px: Math.max(0.1, Math.min(totalL - 0.1, snapM(pos.mx))), py: Math.max(0.1, Math.min(totalW - 0.1, snapM(pos.my))) }
        : el));
      return;
    }
    setHover(pos);
  }, [dragging, ox, oy, scale, totalL, totalW, setInteriorElements]);

  const handleMouseUp = useCallback(() => { if (dragging) setDragging(null); }, [dragging]);
  const handleMouseLeave = useCallback(() => { setHover(null); if (dragging) setDragging(null); }, [dragging]);

  const handleCanvasClick = useCallback((e) => {
    if (dragging) return;
    if (!activeTool || activeCategory === "select") { setSelectedId(null); return; }
    const { x, y } = svgCoords(e, svgRef);
    const { mx, my } = svgToModel(x, y);
    const def = getTool(activeTool);
    if (!def) return;
    const newEl = {
      id: Date.now(),
      type: activeTool, kind: def.kind,
      px: Math.max(0.1, Math.min(totalL - 0.1, snapM(mx))),
      py: Math.max(0.1, Math.min(totalW - 0.1, snapM(my))),
    };
    setInteriorElements(prev => [...prev, newEl]);
  }, [activeTool, activeCategory, dragging, ox, oy, scale, totalL, totalW, setInteriorElements]);

  const handleDragStart = useCallback((e, id) => {
    if (activeCategory !== "select" && activeTool) return;
    e.preventDefault(); setDragging(id); setSelectedId(id);
  }, [activeCategory, activeTool]);

  const handleDelete = useCallback((id) => {
    setInteriorElements(prev => prev.filter(el => el.id !== id));
    setSelectedId(null);
  }, [setInteriorElements]);

  const selectCategory = (catId) => {
    setActiveCategory(catId);
    if (catId === "select") { setActiveTool(null); return; }
    const items = TOOL_ITEMS[catId];
    if (items?.length === 1) setActiveTool(items[0].id);
    else setActiveTool(null);
    setSelectedId(null);
  };

  const selectedEl = interiorElements.find(el => el.id === selectedId);
  const innerWalls = interiorElements.filter(el => el.kind === "inner_wall");
  const pointEls   = interiorElements.filter(el => el.kind !== "inner_wall");

  // Active tool info
  const activeToolDef = getTool(activeTool);
  const activeCat = TOOL_CATEGORIES.find(c => c.id === activeCategory);

  return (
    <div className="flex flex-col gap-3">
      {/* ── Top: Category toolbar ─────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1 bg-slate-900/70 border border-slate-700/50 rounded-xl p-1">
          {TOOL_CATEGORIES.map(cat => {
            const Icon = cat.icon;
            const active = activeCategory === cat.id;
            return (
              <button key={cat.id} onClick={() => selectCategory(cat.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  active ? "bg-amber-400/15 text-amber-400 border border-amber-500/30" : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
                }`}>
                <Icon className="w-3.5 h-3.5" />{cat.label}
              </button>
            );
          })}
        </div>
        {/* 2D / 3D toggle */}
        <div className="flex items-center gap-1 bg-slate-900/70 border border-slate-700/50 rounded-xl p-1">
          {[{ id: "2d", label: "2D Grundriss", icon: MousePointer }, { id: "3d", label: "3D Innenansicht", icon: Box }].map(v => {
            const VIcon = v.icon;
            return (
              <button key={v.id} onClick={() => setView(v.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  view === v.id ? "bg-amber-400/15 text-amber-400 border border-amber-500/30" : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
                }`}>
                <VIcon className="w-3.5 h-3.5" />{v.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3">
        {/* ── Left sidebar: sub-tools + cost ──────────────────────────────── */}
        <div className="xl:col-span-3 space-y-3">

          {/* Sub-tool palette for active category */}
          {activeCategory !== "select" && TOOL_ITEMS[activeCategory] && (
            <div className="bg-slate-900/70 border border-slate-700/50 rounded-2xl overflow-hidden">
              <div className="px-4 py-2.5 border-b border-slate-700/50 bg-slate-900/50">
                <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  {activeCat && <activeCat.icon className="w-3.5 h-3.5" style={{ color: activeCat.color }} />}
                  {activeCat?.label}
                </h3>
              </div>
              <div className="p-2 space-y-1">
                {TOOL_ITEMS[activeCategory].map(tool => (
                  <button key={tool.id} onClick={() => setActiveTool(tool.id)}
                    className={`w-full text-left flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                      activeTool === tool.id
                        ? "bg-amber-400/15 text-amber-300 border border-amber-500/30"
                        : "text-slate-400 hover:text-slate-300 hover:bg-slate-800/50 border border-transparent"
                    }`}>
                    <span className="text-base leading-none" style={{ color: tool.color }}>{tool.icon}</span>
                    <span className="flex-1">{tool.label}</span>
                    {tool.cost && <span className="text-[10px] text-slate-500">€{tool.cost}</span>}
                  </button>
                ))}
              </div>
              {activeTool && (
                <div className="px-4 py-2 border-t border-slate-700/40 bg-slate-950/40">
                  <p className="text-[10px] text-amber-400/80 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse inline-block" />
                    {activeToolDef?.label} — Klick auf Grundriss zum Platzieren
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Quick floor material for select mode */}
          {activeCategory === "select" && (
            <div className="bg-slate-900/70 border border-slate-700/50 rounded-2xl overflow-hidden">
              <div className="px-4 py-2.5 border-b border-slate-700/50 bg-slate-900/50">
                <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Bodenbelag</h3>
              </div>
              <div className="p-2 space-y-1">
                {Object.entries({ vinyl: "Vinyl", laminat: "Laminat", industrial: "Industrie", tiles: "Fliesen", wood_look: "Holz" }).map(([k, label]) => (
                  <button key={k} onClick={() => state.updateInteriorConfig({ ...state.mergedInteriorConfig, floor_material: k })}
                    className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition-all ${
                      (state.mergedInteriorConfig?.floor_material === k)
                        ? "border-amber-500/50 bg-amber-500/10 text-amber-300"
                        : "border-slate-700/40 text-slate-500 hover:text-slate-300 hover:border-slate-600"
                    }`}>{label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Costs */}
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: "Grundfläche", value: `${state.interiorCosts.floorArea} m²` },
                { label: "Montagezeit", value: `${state.interiorCosts.totalHours} h` },
              ].map(({ label, value }) => (
                <div key={label} className="bg-slate-900/50 rounded-lg border border-slate-700/40 p-2 text-center">
                  <p className="text-sm font-bold font-mono text-amber-400">{value}</p>
                  <p className="text-[10px] text-slate-500">{label}</p>
                </div>
              ))}
            </div>
            <WallsCostSummary walls={walls || []} />
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-3">
              <p className="text-[10px] text-amber-400/70 uppercase tracking-wider mb-1">Gesamtkosten</p>
              <p className="text-lg font-bold font-mono text-amber-400">
                €{state.totalCost.grandTotal.toLocaleString("de-DE")}
              </p>
              <p className="text-[10px] text-slate-500">
                Struktur €{state.costs.total.toLocaleString("de-DE")} + Innenausbau €{(state.interiorCosts.total || 0).toLocaleString("de-DE")}
              </p>
            </div>
            <InteriorCostBreakdown costs={state.interiorCosts} hourlyRate={state.hourlyRate} />
          </div>
        </div>

        {/* ── Right: Main canvas ───────────────────────────────────────────── */}
        <div className="xl:col-span-9">
          <div className="bg-slate-900/70 border border-slate-700/50 rounded-2xl overflow-hidden">
            {/* Canvas header */}
            <div className="px-4 py-2.5 border-b border-slate-700/50 bg-slate-900/50 flex items-center justify-between">
              <div>
                <h2 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Interaktiver Grundriss</h2>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  {activeTool && activeToolDef
                    ? `Modus: ${activeToolDef.label} platzieren — Klick auf Grundriss`
                    : "Elemente auswählen · ziehen · löschen"}
                </p>
              </div>
              <div className="flex items-center gap-2 text-[10px] text-slate-500">
                <span>{interiorElements.length} Elemente</span>
                <span>·</span>
                <span>{totalL.toFixed(2)} × {totalW.toFixed(2)} m</span>
                {interiorElements.length > 0 && (
                  <button onClick={() => setInteriorElements([])}
                    className="ml-2 text-slate-500 hover:text-rose-400 border border-slate-700/40 hover:border-rose-500/30 rounded px-2 py-0.5 transition-colors">
                    Alle löschen
                  </button>
                )}
              </div>
            </div>

            {/* 2D Canvas */}
            {view === "2d" && (
              <svg ref={svgRef} viewBox={`0 0 ${SVG_W} ${SVG_H}`}
                className="w-full"
                style={{ cursor: activeTool && activeCategory !== "select" ? "crosshair" : dragging ? "grabbing" : "default", background: "#060c18" }}
                onMouseMove={handleMouseMove} onMouseLeave={handleMouseLeave}
                onMouseUp={handleMouseUp} onClick={handleCanvasClick}>

                <defs>
                  <pattern id="uGrid" patternUnits="userSpaceOnUse" width={scale * 0.5} height={scale * 0.5}>
                    <path d={`M ${scale * 0.5} 0 L 0 0 0 ${scale * 0.5}`} fill="none" stroke="#111827" strokeWidth="0.5" />
                  </pattern>
                  {config?.floor_material === "tiles" && (
                    <pattern id="tilesF" patternUnits="userSpaceOnUse" width="18" height="18">
                      <rect width="18" height="18" fill={floorFill} />
                      <path d="M0,9 H18 M9,0 V18" stroke="#1e293b" strokeWidth="0.5" opacity="0.5" />
                    </pattern>
                  )}
                </defs>

                <rect width={SVG_W} height={SVG_H} fill="#060c18" />

                {/* Module backgrounds */}
                <ModuleRects modules={modules} ox={ox} oy={oy} scale={scale} bbox={bbox} />

                {/* Floor fill */}
                <rect x={ox + wallT} y={oy + wallT} width={drawL - wallT * 2} height={drawW - wallT * 2}
                  fill={config?.floor_material === "tiles" ? "url(#tilesF)" : floorFill} />
                <rect x={ox + wallT} y={oy + wallT} width={drawL - wallT * 2} height={drawW - wallT * 2}
                  fill="url(#uGrid)" opacity={0.4} />

                {/* Outer walls */}
                {["top","bottom","left","right"].map(side => {
                  const R = { top:[ox,oy,drawL,wallT], bottom:[ox,oy+drawW-wallT,drawL,wallT], left:[ox,oy,wallT,drawW], right:[ox+drawL-wallT,oy,wallT,drawW] };
                  const [rx,ry,rw,rh] = R[side];
                  return <rect key={side} x={rx} y={ry} width={rw} height={rh} fill="#1e2d3d" stroke="#475569" strokeWidth={0.8} />;
                })}
                <rect x={ox} y={oy} width={drawL} height={drawW} fill="none" stroke="#475569" strokeWidth={1.5} rx={1} />

                {/* Placed doors/windows from main floorplan */}
                {(elements || []).map((el, i) => {
                  if (!el.wall || !el.pos) return null;
                  const isH = el.wall === "top" || el.wall === "bottom";
                  const elW = (el.width_mm || 875) / 1000 * scale;
                  const color = el.kind === "door" ? "#fb923c" : "#7dd3fc";
                  const cx = isH ? ox + el.pos * scale : (el.wall === "left" ? ox : ox + drawL);
                  const cy = isH ? (el.wall === "bottom" ? oy + drawW : oy) : oy + el.pos * scale;
                  return (
                    <g key={i}>
                      <rect x={isH ? cx - elW/2 : cx - wallT} y={isH ? cy - wallT : cy - elW/2}
                        width={isH ? elW : wallT} height={isH ? wallT : elW}
                        fill={color} fillOpacity={0.4} stroke={color} strokeWidth={1} />
                    </g>
                  );
                })}

                {/* Interior walls (from separate wall drawing system) */}
                {(walls || []).map((w, i) => {
                  const x1 = ox + (w.start_x - bbox.minX) * scale;
                  const y1 = oy + (w.start_y - bbox.minY) * scale;
                  const x2 = ox + (w.end_x - bbox.minX) * scale;
                  const y2 = oy + (w.end_y - bbox.minY) * scale;
                  return (
                    <g key={i}>
                      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#a78bfa" strokeWidth={3} strokeLinecap="round" />
                      <circle cx={x1} cy={y1} r={3} fill="#a78bfa" />
                      <circle cx={x2} cy={y2} r={3} fill="#a78bfa" />
                    </g>
                  );
                })}

                {/* Interior user-placed inner walls */}
                {innerWalls.map(el => (
                  <InnerWallSvg key={el.id} el={el} ox={ox} oy={oy} scale={scale} drawL={drawL} wallT={wallT}
                    selected={selectedId === el.id} onClick={setSelectedId} onDragStart={handleDragStart} />
                ))}

                {/* Point elements */}
                {pointEls.map(el => (
                  <PointSvg key={el.id} el={el} ox={ox} oy={oy} scale={scale}
                    selected={selectedId === el.id} onClick={setSelectedId} onDragStart={handleDragStart} />
                ))}

                {/* Ghost preview */}
                <Ghost toolId={activeTool} hover={hover} ox={ox} oy={oy} scale={scale}
                  drawL={drawL} wallT={wallT} totalL={totalL} totalW={totalW} />

                {/* Dimensions */}
                <line x1={ox} y1={oy + drawW + 20} x2={ox + drawL} y2={oy + drawW + 20} stroke="#334155" strokeWidth={0.7} />
                <text x={ox + drawL / 2} y={oy + drawW + 33} textAnchor="middle" fontSize={9} fill="#64748b" fontFamily="monospace">{totalL.toFixed(2)} m</text>
                <line x1={ox - 20} y1={oy} x2={ox - 20} y2={oy + drawW} stroke="#334155" strokeWidth={0.7} />
                <text x={ox - 32} y={oy + drawW / 2} textAnchor="middle" fontSize={9} fill="#64748b" fontFamily="monospace"
                  transform={`rotate(-90, ${ox - 32}, ${oy + drawW / 2})`}>{totalW.toFixed(2)} m</text>

                {/* Scale bar */}
                <g opacity={0.35}>
                  <rect x={ox} y={oy + drawW + 42} width={scale} height={2} fill="#475569" />
                  <text x={ox + scale / 2} y={oy + drawW + 52} textAnchor="middle" fontSize={7} fill="#64748b" fontFamily="monospace">1 m</text>
                </g>
              </svg>
            )}

            {/* 3D View */}
            {view === "3d" && (
              <div className="p-4">
                <Interior3DView config={config} elements={elements} modules={modules} walls={walls} />
              </div>
            )}

            {/* Selected element inspector */}
            {selectedEl && view === "2d" && (
              <div className="border-t border-slate-700/50 px-4 py-3 flex items-center justify-between bg-slate-900/40">
                <div className="flex items-center gap-2.5">
                  <div className="w-3 h-3 rounded-full" style={{ background: getTool(selectedEl.type)?.color || "#94a3b8" }} />
                  <div>
                    <p className="text-xs font-semibold text-slate-200">{getTool(selectedEl.type)?.label}</p>
                    <p className="text-[10px] text-slate-500 font-mono">
                      x: {selectedEl.px?.toFixed(2) ?? "—"} m · y: {selectedEl.py?.toFixed(2) ?? "—"} m
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {getTool(selectedEl.type)?.cost && (
                    <span className="text-xs text-slate-500">€{getTool(selectedEl.type).cost.toLocaleString("de-DE")}</span>
                  )}
                  <button onClick={() => handleDelete(selectedEl.id)}
                    className="text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 p-1.5 rounded-lg transition-colors">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}