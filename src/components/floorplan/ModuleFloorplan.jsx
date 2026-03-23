import React, { useRef, useState, useCallback, useMemo } from "react";
import { Trash2, Copy, Plus, X, MousePointer, Ruler, Layers, AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import { MODULE_DEFS, getModuleDef, getBoundingBox, getDockPositions } from "@/hooks/useModuleLayout";
import StructuralStatusPanel, { StatusBadge } from "@/components/structural/StructuralStatusPanel";

const SVG_W = 700;
const SVG_H = 420;
const PAD = 60;

function toGrid(val, unit = 0.5) { return Math.round(val / unit); }
function fromGrid(val, unit = 0.5) { return val * unit; }

function getScale(modules, level) {
  const levelMods = level === "all" ? modules : modules.filter(m => (m.level ?? 0) === level);
  const bbox = getBoundingBox(levelMods.length > 0 ? levelMods : modules);
  const totalW = bbox.maxX - bbox.minX;
  const totalH = bbox.maxY - bbox.minY;
  const scaleX = (SVG_W - PAD * 2) / Math.max(totalW, 3);
  const scaleY = (SVG_H - PAD * 2) / Math.max(totalH, 2.44);
  return { scale: Math.min(scaleX, scaleY), bbox };
}

const STANDARD_COLORS = {
  "3m":  { fill: "#1e1b4b", stroke: "#6366f1", label: "#818cf8" },
  "6m":  { fill: "#1c1400", stroke: "#f59e0b", label: "#fbbf24" },
  "12m": { fill: "#0a1f12", stroke: "#4ade80", label: "#86efac" },
};
const CUSTOM_COLORS = { fill: "#1a0a2e", stroke: "#e879f9", label: "#f0abfc" };

function getColors(m) {
  if (m.type === "custom") return CUSTOM_COLORS;
  return STANDARD_COLORS[m.type] ?? CUSTOM_COLORS;
}

// Status overlay color for structural check
function statusOverlay(status) {
  if (status === "error")   return { fill: "#f43f5e", opacity: 0.18, stroke: "#f43f5e" };
  if (status === "warning") return { fill: "#f59e0b", opacity: 0.15, stroke: "#f59e0b" };
  return { fill: "transparent", opacity: 0, stroke: "transparent" };
}

const LEVEL_COLORS = ["#f59e0b", "#6366f1", "#4ade80"]; // EG, 1.OG, 2.OG
const LEVEL_LABELS = ["EG", "1. OG", "2. OG"];

// ── Module Rectangle ──────────────────────────────────────────────────────────
function ModuleRect({ m, scale, ox, oy, minGx, minGy, selected, docking, onClick, onDragStart, moduleStatus, isGhost }) {
  const def = getModuleDef(m);
  const colors = getColors(m);
  const UNIT = 0.5;
  const px = ox + fromGrid(m.gx - minGx, UNIT) * scale;
  const py = oy + fromGrid(m.gy - minGy, UNIT) * scale;
  const pw = def.length * scale;
  const ph = def.width * scale;
  const status = moduleStatus?.[m.id] ?? "ok";
  const overlay = statusOverlay(status);
  const lv = m.level ?? 0;
  const lvColor = LEVEL_COLORS[lv] ?? "#94a3b8";

  return (
    <g style={{ cursor: docking ? "default" : isGhost ? "default" : "grab", opacity: isGhost ? 0.4 : 1 }}
      onClick={(e) => { if (!isGhost) { e.stopPropagation(); onClick(m.id); } }}
      onMouseDown={(e) => { if (!docking && !isGhost) { e.stopPropagation(); onDragStart(e, m.id); } }}>
      {/* Shadow */}
      <rect x={px+3} y={py+3} width={pw} height={ph} rx={4} fill="#000" opacity={0.25} />
      {/* Body */}
      <rect x={px} y={py} width={pw} height={ph} rx={3} fill={colors.fill}
        stroke={selected ? "#fff" : colors.stroke} strokeWidth={selected ? 2.5 : 1.5} />
      {/* Status overlay */}
      {status !== "ok" && (
        <rect x={px} y={py} width={pw} height={ph} rx={3}
          fill={overlay.fill} fillOpacity={overlay.opacity}
          stroke={overlay.stroke} strokeWidth={2} strokeOpacity={0.6} />
      )}
      {/* Level color stripe at top */}
      <rect x={px} y={py} width={pw} height={4} rx={2} fill={lvColor} opacity={0.6} />
      {/* Level badge */}
      <rect x={px + pw - 28} y={py + 5} width={24} height={11} rx={2} fill={lvColor} fillOpacity={0.25}
        stroke={lvColor} strokeOpacity={0.6} strokeWidth={0.8} />
      <text x={px + pw - 16} y={py + 13} textAnchor="middle" fontSize={7} fill={lvColor}
        fontWeight="700" fontFamily="monospace">{LEVEL_LABELS[lv] ?? `L${lv}`}</text>
      {/* Grid lines */}
      {Array.from({ length: Math.max(0, Math.floor(def.length / 0.5) - 1) }, (_, i) => (
        <line key={i} x1={px+(i+1)*scale*0.5} y1={py} x2={px+(i+1)*scale*0.5} y2={py+ph}
          stroke={colors.stroke} strokeWidth={0.5} opacity={0.2} />
      ))}
      {/* Custom badge */}
      {m.type === "custom" && (
        <text x={px+14} y={py+24} textAnchor="middle" fontSize={7} fill="#f0abfc" fontWeight="700" fontFamily="monospace">CUSTOM</text>
      )}
      {/* Label */}
      <text x={px+pw/2} y={py+ph/2-4} textAnchor="middle" fontSize={Math.min(13, pw*0.12)}
        fill={colors.label} fontWeight="700" fontFamily="monospace">{def.length} × {def.width} m</text>
      <text x={px+pw/2} y={py+ph/2+10} textAnchor="middle" fontSize={Math.min(9, pw*0.09)}
        fill={colors.label} opacity={0.55} fontFamily="monospace">{(def.length*def.width).toFixed(1)} m²</text>
      {/* Status icon */}
      {status === "error"   && <text x={px+7} y={py+ph-6} fontSize={10} fill="#f43f5e">✕</text>}
      {status === "warning" && <text x={px+7} y={py+ph-6} fontSize={10} fill="#f59e0b">!</text>}
      {/* Selection ring */}
      {selected && <rect x={px-4} y={py-4} width={pw+8} height={ph+8} rx={5}
        fill="none" stroke="#fff" strokeWidth={2} strokeDasharray="6 3" opacity={0.7} />}
    </g>
  );
}

// ── Dock Target ───────────────────────────────────────────────────────────────
function DockTarget({ gx, gy, def, scale, ox, oy, minGx, minGy, hovered, onClick, onHover }) {
  const UNIT = 0.5;
  const px = ox + fromGrid(gx - minGx, UNIT) * scale;
  const py = oy + fromGrid(gy - minGy, UNIT) * scale;
  const pw = def.length * scale;
  const ph = def.width * scale;
  return (
    <g style={{ cursor: "pointer" }}
      onClick={(e) => { e.stopPropagation(); onClick(gx, gy); }}
      onMouseEnter={() => onHover({ gx, gy })}
      onMouseLeave={() => onHover(null)}>
      <rect x={px} y={py} width={pw} height={ph} rx={3}
        fill={hovered ? "#22c55e" : "#16a34a"} opacity={hovered ? 0.25 : 0.12}
        stroke="#22c55e" strokeWidth={hovered ? 2 : 1.5} strokeDasharray="5 3" />
      <text x={px+pw/2} y={py+ph/2+5} textAnchor="middle" fontSize={Math.min(16, pw*0.15)}
        fill="#22c55e" opacity={hovered ? 0.9 : 0.5} fontWeight="600">+</text>
    </g>
  );
}

// ── Module Inspector ──────────────────────────────────────────────────────────
function ModuleInspector({ module, moduleCount, onDelete, onDuplicate, structuralCheck }) {
  if (!module) return null;
  const def = getModuleDef(module);
  const colors = getColors(module);
  const status = structuralCheck?.moduleStatus?.[module.id] ?? "ok";
  const myIssues = (structuralCheck?.issues ?? []).filter(i => i.moduleIds?.includes(module.id));
  return (
    <div className="bg-slate-900 border border-slate-700/50 rounded-xl p-3 mt-2 space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full" style={{ background: colors.stroke }} />
          <span className="text-xs font-semibold text-slate-200 uppercase tracking-wider">
            {module.type === "custom" ? "Custom-Modul" : `Modul: ${def.label}`}
          </span>
        </div>
        <StatusBadge status={status} small />
      </div>
      <div className="grid grid-cols-3 gap-2">
        {[
          { label: "Länge",  value: `${def.length} m` },
          { label: "Breite", value: `${def.width} m` },
          { label: "Fläche", value: `${(def.length*def.width).toFixed(2)} m²` },
        ].map(({ label, value }) => (
          <div key={label} className="bg-slate-800/60 rounded-lg p-2 text-center">
            <p className="text-[10px] text-slate-500 mb-0.5">{label}</p>
            <p className="text-xs font-semibold text-slate-200 font-mono">{value}</p>
          </div>
        ))}
      </div>
      {myIssues.length > 0 && (
        <div className="space-y-1">
          {myIssues.map((issue, i) => {
            const color = issue.severity === "error" ? "text-rose-400" : "text-amber-400";
            return (
              <p key={i} className={`text-[10px] ${color} leading-snug flex items-start gap-1.5`}>
                <span className="mt-0.5 shrink-0">{issue.severity === "error" ? "✕" : "!"}</span>
                {issue.message}
              </p>
            );
          })}
        </div>
      )}
      <div className="flex gap-2">
        <button onClick={() => onDuplicate(module.id)}
          className="flex-1 flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg border border-blue-500/40 text-blue-400 hover:bg-blue-500/10 text-xs font-medium transition-colors">
          <Copy className="w-3 h-3" /> Duplizieren
        </button>
        <button onClick={() => onDelete(module.id)} disabled={moduleCount <= 1}
          className="flex-1 flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg border border-rose-500/40 text-rose-400 hover:bg-rose-500/10 text-xs font-medium transition-colors disabled:opacity-30 disabled:pointer-events-none">
          <Trash2 className="w-3 h-3" /> Löschen
        </button>
      </div>
    </div>
  );
}

// ── Custom Module Form ────────────────────────────────────────────────────────
function CustomModuleForm({ onStart }) {
  const [open, setOpen] = useState(false);
  const [length, setLength] = useState("");
  const [width, setWidth] = useState("2.44");
  const [error, setError] = useState("");

  function validate() {
    const l = parseFloat(length), w = parseFloat(width);
    if (!l || !w) return "Bitte Länge und Breite eingeben.";
    if (l <= 0 || w <= 0) return "Werte müssen positiv sein.";
    if (l > 50) return "Länge max. 50 m.";
    if (w > 20) return "Breite max. 20 m.";
    if (l < 0.5) return "Länge mind. 0.5 m.";
    if (w < 0.5) return "Breite mind. 0.5 m.";
    return "";
  }

  function handleAdd() {
    const err = validate();
    if (err) { setError(err); return; }
    onStart("custom", { length: parseFloat(length), width: parseFloat(width) });
    setOpen(false); setLength(""); setWidth("2.44"); setError("");
  }

  if (!open) return (
    <button onClick={() => setOpen(true)}
      className="w-full px-2 py-2 rounded-lg text-xs border border-fuchsia-500/40 text-fuchsia-400 hover:text-fuchsia-200 hover:bg-fuchsia-500/10 text-left">
      <div className="flex items-center gap-1.5"><Ruler className="w-3 h-3" /><span className="font-bold">Custom-Maß</span></div>
      <div className="text-[10px] opacity-60 mt-0.5">Eigene Länge & Breite</div>
    </button>
  );

  return (
    <div className="border border-fuchsia-500/40 rounded-lg p-3 space-y-2 bg-fuchsia-500/5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-fuchsia-300 flex items-center gap-1.5"><Ruler className="w-3 h-3" /> Custom-Modul</span>
        <button onClick={() => { setOpen(false); setError(""); }}><X className="w-3.5 h-3.5 text-slate-500 hover:text-slate-300" /></button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {[["Länge (m) *", length, setLength, "0.5", "50"], ["Breite (m) *", width, setWidth, "0.5", "20"]].map(([label, val, setter, min, max]) => (
          <div key={label}>
            <label className="text-[10px] text-slate-400 block mb-1">{label}</label>
            <input type="number" min={min} max={max} step="0.5" value={val}
              onChange={e => { setter(e.target.value); setError(""); }}
              className="w-full bg-slate-800 border border-slate-600 rounded px-2 py-1 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-fuchsia-500" />
          </div>
        ))}
      </div>
      {error && <p className="text-[10px] text-rose-400">{error}</p>}
      <button onClick={handleAdd}
        className="w-full py-1.5 rounded-lg text-xs font-semibold bg-fuchsia-600/20 border border-fuchsia-500/50 text-fuchsia-300 hover:bg-fuchsia-500/30">
        Modul anlegen & platzieren
      </button>
    </div>
  );
}

// ══ Main Component ════════════════════════════════════════════════════════════
export default function ModuleFloorplan({
  modules, selectedId, activeLevel, setActiveLevel, levels, addLevel,
  placingType, dockPositions, onPlace, onSelect, onDelete, onDuplicate,
  onMove, onDeselect, startPlacing, cancelPlacing, placingCustomDims,
  structuralCheck,
}) {
  const svgRef = useRef(null);
  const [dragging, setDragging] = useState(null);
  const [hoveredDock, setHoveredDock] = useState(null);
  const [showAllLevels, setShowAllLevels] = useState(false);

  const placingDef = useMemo(() => {
    if (!placingType) return null;
    if (placingType === "custom" && placingCustomDims) return { ...placingCustomDims, isCustom: true };
    return MODULE_DEFS[placingType] ?? null;
  }, [placingType, placingCustomDims]);

  // Modules to render: active level + ghost of other levels when showAllLevels
  const visibleModules = useMemo(() => {
    if (showAllLevels) return modules;
    return modules.filter(m => (m.level ?? 0) === activeLevel);
  }, [modules, activeLevel, showAllLevels]);

  const ghostModules = useMemo(() => {
    if (!showAllLevels) return [];
    return modules.filter(m => (m.level ?? 0) !== activeLevel);
  }, [modules, activeLevel, showAllLevels]);

  const { scale, bbox } = useMemo(() => {
    const mods = showAllLevels ? modules : visibleModules;
    return getScale(
      placingType && placingDef
        ? [...mods, ...dockPositions.map(d => ({ id: -1, type: placingType, customDims: placingType === "custom" ? placingCustomDims : undefined, gx: d.gx, gy: d.gy, level: activeLevel }))]
        : mods,
      "all"
    );
  }, [modules, visibleModules, placingType, placingDef, dockPositions, placingCustomDims, activeLevel, showAllLevels]);

  const UNIT = 0.5;
  const minGx = toGrid(bbox.minX, UNIT);
  const minGy = toGrid(bbox.minY, UNIT);
  const totalW_svg = (bbox.maxX - bbox.minX) * scale;
  const totalH_svg = (bbox.maxY - bbox.minY) * scale;
  const ox = (SVG_W - totalW_svg) / 2;
  const oy = (SVG_H - totalH_svg) / 2;

  function getSvgCoords(e) {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    const cy = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: (cx - rect.left) * SVG_W / rect.width, y: (cy - rect.top) * SVG_H / rect.height };
  }

  const handleDragStart = useCallback((e, id) => {
    if (placingType) return;
    e.preventDefault();
    const m = modules.find(m => m.id === id);
    if (!m) return;
    const { x, y } = getSvgCoords(e);
    setDragging({ id, startSvgX: x, startSvgY: y, startGx: m.gx, startGy: m.gy });
    onSelect(id);
  }, [placingType, modules, onSelect]);

  const handleMouseMove = useCallback((e) => {
    if (!dragging) return;
    const { x, y } = getSvgCoords(e);
    const dx = x - dragging.startSvgX, dy = y - dragging.startSvgY;
    onMove(dragging.id, dragging.startGx + Math.round(dx / scale / UNIT), dragging.startGy + Math.round(dy / scale / UNIT));
  }, [dragging, scale, onMove]);

  const handleMouseUp = useCallback(() => setDragging(null), []);

  const selectedModule = modules.find(m => m.id === selectedId);
  const placingLabel = placingType === "custom" && placingCustomDims
    ? `${placingCustomDims.length}×${placingCustomDims.width} m (Custom)`
    : MODULE_DEFS[placingType]?.label;

  const maxLevel = levels.length > 0 ? Math.max(...levels) : 0;
  const canAddLevel = maxLevel < 2;

  return (
    <div className="space-y-2">

      {/* ── Level selector ─────────────────────────────────────────────── */}
      <div className="bg-slate-900/80 border border-slate-700/60 rounded-xl p-3 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-300 flex items-center gap-2">
            <Layers className="w-3.5 h-3.5 text-indigo-400" /> Geschossebene
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowAllLevels(v => !v)}
              className={`text-[10px] px-2 py-0.5 rounded border transition-colors font-medium ${
                showAllLevels ? "bg-indigo-500/20 text-indigo-300 border-indigo-500/40" : "text-slate-500 border-slate-700 hover:text-slate-300"
              }`}>
              Alle Ebenen
            </button>
            {canAddLevel && (
              <button onClick={addLevel}
                className="flex items-center gap-1 text-[10px] px-2 py-0.5 rounded border border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/10 font-medium transition-colors">
                <Plus className="w-3 h-3" /> Etage
              </button>
            )}
          </div>
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {levels.map(lv => {
            const active = activeLevel === lv;
            const lvColor = LEVEL_COLORS[lv] ?? "#94a3b8";
            const count = modules.filter(m => (m.level ?? 0) === lv).length;
            return (
              <button key={lv} onClick={() => setActiveLevel(lv)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all flex items-center gap-1.5 ${
                  active ? "text-white" : "text-slate-400 border-slate-700/50 hover:text-slate-200 hover:bg-slate-800/60"
                }`}
                style={active ? { background: lvColor + "25", borderColor: lvColor + "80", color: lvColor } : {}}>
                {LEVEL_LABELS[lv] ?? `Level ${lv}`}
                <span className="text-[9px] opacity-70">({count})</span>
              </button>
            );
          })}
          {!canAddLevel && (
            <span className="text-[10px] text-slate-600 self-center">Max. 3 Geschosse</span>
          )}
        </div>
      </div>

      {/* ── Module palette ─────────────────────────────────────────────── */}
      <div className="bg-slate-900/80 border border-slate-700/60 rounded-xl p-3 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-2">
            <Plus className="w-3.5 h-3.5 text-green-400" />
            Modul · <span style={{ color: LEVEL_COLORS[activeLevel] ?? "#94a3b8" }}>{LEVEL_LABELS[activeLevel] ?? `Level ${activeLevel}`}</span>
          </span>
          {placingType && (
            <button onClick={cancelPlacing}
              className="flex items-center gap-1 text-xs text-rose-400 hover:text-rose-300 border border-rose-500/30 rounded px-2 py-0.5">
              <X className="w-3 h-3" /> Abbrechen
            </button>
          )}
        </div>

        {placingType && (
          <div className="flex items-center gap-2 bg-green-500/10 border border-green-500/30 rounded-lg px-3 py-2">
            <MousePointer className="w-3.5 h-3.5 text-green-400 shrink-0" />
            <span className="text-xs text-green-300">
              Klicken Sie auf eine grüne Position um das <strong>{placingLabel}-Modul</strong> auf <strong>{LEVEL_LABELS[activeLevel]}</strong> anzudocken
            </span>
          </div>
        )}

        <div className="grid grid-cols-3 gap-2">
          {Object.entries(MODULE_DEFS).map(([key, def]) => {
            const colors = STANDARD_COLORS[key];
            const active = placingType === key;
            return (
              <button key={key}
                onClick={() => active ? cancelPlacing() : startPlacing(key)}
                className={`px-2 py-2 rounded-lg text-xs transition-all border text-left ${
                  active ? "border-green-500/60 bg-green-500/15 text-green-200" : "border-slate-700/50 text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
                }`}
                style={active ? {} : { borderColor: colors.stroke + "40" }}>
                <div className="font-bold" style={{ color: active ? undefined : colors.stroke }}>{def.label}</div>
                <div className="text-[10px] opacity-60">{def.length}×{def.width} m</div>
              </button>
            );
          })}
        </div>
        <CustomModuleForm onStart={startPlacing} />
      </div>

      {/* ── SVG Canvas ─────────────────────────────────────────────────── */}
      <div className="relative">
        <svg ref={svgRef} viewBox={`0 0 ${SVG_W} ${SVG_H}`} className="w-full rounded-xl"
          style={{ background: "#0a0f1a", cursor: placingType ? "crosshair" : dragging ? "grabbing" : "default" }}
          onMouseMove={handleMouseMove} onMouseUp={handleMouseUp} onMouseLeave={handleMouseUp}
          onClick={() => { if (!placingType) onDeselect(); }}>
          <defs>
            <pattern id="mfGrid" patternUnits="userSpaceOnUse" width={scale * UNIT} height={scale * UNIT}>
              <path d={`M ${scale*UNIT} 0 L 0 0 0 ${scale*UNIT}`} fill="none" stroke="#1e293b" strokeWidth="0.5" />
            </pattern>
          </defs>
          <rect width={SVG_W} height={SVG_H} fill="#0a0f1a" />
          <rect width={SVG_W} height={SVG_H} fill="url(#mfGrid)" opacity={0.6} />

          {/* Ghost modules from other levels */}
          {ghostModules.map(m => (
            <ModuleRect key={`ghost-${m.id}`} m={m} scale={scale} ox={ox} oy={oy}
              minGx={minGx} minGy={minGy} selected={false} docking={true}
              onClick={() => {}} onDragStart={() => {}}
              moduleStatus={structuralCheck?.moduleStatus}
              isGhost={true} />
          ))}

          {/* Dock targets */}
          {placingType && placingDef && dockPositions.map((dp, i) => (
            <DockTarget key={i} gx={dp.gx} gy={dp.gy} def={placingDef}
              scale={scale} ox={ox} oy={oy} minGx={minGx} minGy={minGy}
              hovered={hoveredDock?.gx === dp.gx && hoveredDock?.gy === dp.gy}
              onClick={onPlace} onHover={setHoveredDock} />
          ))}

          {/* Active level modules */}
          {visibleModules.map(m => (
            <ModuleRect key={m.id} m={m} scale={scale} ox={ox} oy={oy}
              minGx={minGx} minGy={minGy}
              selected={selectedId === m.id} docking={!!placingType}
              onClick={onSelect} onDragStart={handleDragStart}
              moduleStatus={structuralCheck?.moduleStatus}
              isGhost={false} />
          ))}

          {/* Dimensions */}
          {modules.length > 0 && (() => {
            const tw = bbox.maxX - bbox.minX, th = bbox.maxY - bbox.minY;
            return (
              <g opacity={0.5}>
                <line x1={ox} y1={oy-18} x2={ox+tw*scale} y2={oy-18} stroke="#64748b" strokeWidth={1} />
                <text x={ox+tw*scale/2} y={oy-22} textAnchor="middle" fontSize={9} fill="#94a3b8" fontFamily="monospace">{tw.toFixed(1)} m</text>
                <line x1={ox-20} y1={oy} x2={ox-20} y2={oy+th*scale} stroke="#64748b" strokeWidth={1} />
                <text x={ox-28} y={oy+th*scale/2} textAnchor="middle" fontSize={9} fill="#94a3b8" fontFamily="monospace"
                  transform={`rotate(-90,${ox-28},${oy+th*scale/2})`}>{th.toFixed(1)} m</text>
              </g>
            );
          })()}

          {/* Scale bar */}
          <g opacity={0.4}>
            <rect x={SVG_W-PAD-scale} y={SVG_H-22} width={scale} height={2.5} rx={1} fill="#475569" />
            <text x={SVG_W-PAD-scale/2} y={SVG_H-12} textAnchor="middle" fontSize={8} fill="#64748b" fontFamily="monospace">1 m</text>
          </g>

          {selectedId && !placingType && (
            <text x={8} y={SVG_H-8} fontSize={8} fill="#64748b" fontFamily="sans-serif" opacity={0.5}>
              Modul ziehen zum Verschieben
            </text>
          )}
        </svg>

        {/* Stats overlay */}
        <div className="absolute top-2 right-2 bg-slate-900/85 border border-slate-700/50 rounded-lg px-2.5 py-1.5 text-[10px] space-y-0.5 pointer-events-none backdrop-blur-sm">
          <div className="text-slate-400"><span className="font-semibold text-slate-200">{modules.length}</span> Module gesamt</div>
          <div className="text-slate-400"><span className="font-semibold text-amber-400">{modules.filter(m=>(m.level??0)===activeLevel).length}</span> auf {LEVEL_LABELS[activeLevel]}</div>
          <div className="text-slate-400"><span className="font-semibold text-amber-400">{modules.reduce((s,m)=>{const d=getModuleDef(m);return s+d.length*d.width;},0).toFixed(1)}</span> m² gesamt</div>
        </div>

        {/* Active level badge */}
        <div className="absolute top-2 left-2 pointer-events-none"
          style={{ background: (LEVEL_COLORS[activeLevel] ?? "#94a3b8") + "25", border: `1px solid ${(LEVEL_COLORS[activeLevel] ?? "#94a3b8")}60`, borderRadius: 8, padding: "3px 8px" }}>
          <span className="text-[10px] font-bold" style={{ color: LEVEL_COLORS[activeLevel] ?? "#94a3b8" }}>
            Aktiv: {LEVEL_LABELS[activeLevel] ?? `Level ${activeLevel}`}
          </span>
        </div>
      </div>

      {/* Structural status */}
      {structuralCheck && <StructuralStatusPanel structuralCheck={structuralCheck} />}

      {/* Inspector */}
      {selectedModule && (
        <ModuleInspector module={selectedModule} moduleCount={modules.length}
          onDelete={onDelete} onDuplicate={onDuplicate} structuralCheck={structuralCheck} />
      )}
    </div>
  );
}