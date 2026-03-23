import React, { useState, useRef, useCallback, useMemo, useEffect } from "react";
import WallPropertiesPanel from "./WallPropertiesPanel";
import ProtectedZonesLegend from "./ProtectedZonesLegend";
import { Zap } from "lucide-react";
import {
  getSnapPoints,
  applySnapping,
  validateWallPlacement,
  getModuleForPoint,
} from "./wallDrawingEngine";

const MATERIAL_CONFIG = {
  gypsum_single: { name: "Gipskarton einfach", cost: 15, thickness: 75 },
  gypsum_double: { name: "Gipskarton doppelt", cost: 28, thickness: 100 },
  osb_gypsum:    { name: "OSB + Gipskarton",   cost: 32, thickness: 100 },
  chipboard_10:  { name: "Sperrholz 10mm",      cost: 12, thickness: 75  },
  chipboard_12:  { name: "Sperrholz 12mm",      cost: 14, thickness: 75  },
  chipboard_16:  { name: "Sperrholz 16mm",      cost: 18, thickness: 100 },
  chipboard_18:  { name: "Sperrholz 18mm",      cost: 22, thickness: 120 },
};

const GRID_UNIT = 0.5; // metres — matches useModuleLayout

function calcWallProps(p1, p2) {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const length = Math.sqrt(dx * dx + dy * dy);
  const angle  = Math.atan2(dy, dx) * (180 / Math.PI);
  const alignment = Math.abs(dy) < 0.05 ? "horizontal" : Math.abs(dx) < 0.05 ? "vertical" : "diagonal";
  return { length, angle, alignment };
}

function distToSegment(pt, p1, p2) {
  const dx = p2.x - p1.x, dy = p2.y - p1.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(pt.x - p1.x, pt.y - p1.y);
  const t = Math.max(0, Math.min(1, ((pt.x - p1.x) * dx + (pt.y - p1.y) * dy) / lenSq));
  return Math.hypot(pt.x - (p1.x + t * dx), pt.y - (p1.y + t * dy));
}

// ── Canvas Renderer (pure side-effect component) ──────────────────────────────
function CanvasRenderer({ canvasRef, modules, walls, selectedWall, isDrawing, startPoint, previewPoint, previewValid, previewError, snapPoints, worldToCanvas, elements }) {
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Grid
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 0.5;
    for (let i = 0; i < canvas.width; i += 50) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, canvas.height); ctx.stroke(); }
    for (let i = 0; i < canvas.height; i += 50) { ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(canvas.width, i); ctx.stroke(); }

    // Module outlines
    (modules || []).forEach((m) => {
      const type = m.type || m.module_type || "6m";
      const len  = { "3m": 3, "6m": 6, "12m": 12 }[type] || 6;
      const wx = m.gx != null ? m.gx * GRID_UNIT : (m.position_x || 0);
      const wy = m.gy != null ? m.gy * GRID_UNIT : (m.position_y || 0);
      const c1 = worldToCanvas(wx, wy);
      const c2 = worldToCanvas(wx + len, wy + 2.44);
      ctx.strokeStyle = "#475569"; ctx.lineWidth = 2;
      ctx.strokeRect(c1.cx, c1.cy, c2.cx - c1.cx, c2.cy - c1.cy);
      ctx.fillStyle = "#334155"; ctx.font = "10px monospace";
      ctx.fillText(type, c1.cx + 4, c1.cy + 14);
    });

    // Protected zones for openings
    (elements || []).forEach((el) => {
      if (!el.pos || !el.kind) return;
      const elW = (el.width_mm || (el.kind === "door" ? 875 : 1000)) / 1000;
      const pad = el.kind === "door" ? 0.25 : 0.10;
      const color = el.kind === "door" ? "#ea580c" : "#d946a6";
      const a1 = worldToCanvas(el.pos - elW / 2, 0);
      const a2 = worldToCanvas(el.pos + elW / 2, 0);
      const z1 = worldToCanvas(el.pos - elW / 2 - pad, 0);
      const z2 = worldToCanvas(el.pos + elW / 2 + pad, 0);
      ctx.fillStyle = color; ctx.globalAlpha = 0.12;
      ctx.fillRect(a1.cx, 0, a2.cx - a1.cx, canvas.height);
      ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.globalAlpha = 0.5;
      ctx.setLineDash([3, 3]);
      ctx.strokeRect(z1.cx, 0, z2.cx - z1.cx, canvas.height);
      ctx.setLineDash([]); ctx.globalAlpha = 1;
      ctx.fillStyle = color; ctx.font = "9px monospace";
      ctx.fillText(el.kind === "door" ? "T" : "F", a1.cx + 2, 12);
    });

    // Existing walls
    (walls || []).forEach((wall) => {
      const p1 = worldToCanvas(wall.start_x, wall.start_y);
      const p2 = worldToCanvas(wall.end_x, wall.end_y);
      const sel = selectedWall?.id === wall.id;
      ctx.strokeStyle = sel ? "#fbbf24" : "#a78bfa"; ctx.lineWidth = sel ? 4 : 3;
      ctx.beginPath(); ctx.moveTo(p1.cx, p1.cy); ctx.lineTo(p2.cx, p2.cy); ctx.stroke();
      [p1, p2].forEach(p => { ctx.fillStyle = sel ? "#fbbf24" : "#a78bfa"; ctx.beginPath(); ctx.arc(p.cx, p.cy, 4, 0, Math.PI * 2); ctx.fill(); });
      const mx = (p1.cx + p2.cx) / 2, my = (p1.cy + p2.cy) / 2;
      ctx.fillStyle = sel ? "#fbbf24" : "#94a3b8"; ctx.font = "10px monospace";
      ctx.fillText(`${wall.length.toFixed(2)}m`, mx - 18, my - 6);
    });

    // Snap points
    if (isDrawing) {
      (snapPoints || []).forEach((sp) => {
        const p = worldToCanvas(sp.x, sp.y);
        ctx.fillStyle = sp.type === "wall_endpoint" ? "#ec4899" : "#3b82f6";
        ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.arc(p.cx, p.cy, 4, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
      });
    }

    // Preview wall
    if (isDrawing && startPoint && previewPoint) {
      const p1 = worldToCanvas(startPoint.x, startPoint.y);
      const p2 = worldToCanvas(previewPoint.x, previewPoint.y);
      const { length } = calcWallProps(startPoint, previewPoint);
      ctx.strokeStyle = previewValid ? "#22c55e" : "#ef4444"; ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.moveTo(p1.cx, p1.cy); ctx.lineTo(p2.cx, p2.cy); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#fbbf24"; ctx.beginPath(); ctx.arc(p1.cx, p1.cy, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = previewValid ? "#22c55e" : "#ef4444"; ctx.beginPath(); ctx.arc(p2.cx, p2.cy, 5, 0, Math.PI * 2); ctx.fill();
      const mx = (p1.cx + p2.cx) / 2, my = (p1.cy + p2.cy) / 2;
      ctx.fillStyle = previewValid ? "#22c55e" : "#ef4444"; ctx.font = "bold 12px monospace";
      ctx.fillText(`${length.toFixed(2)}m`, mx + 6, my - 8);
      if (!previewValid && previewError) { ctx.font = "10px monospace"; ctx.fillText(`✗ ${previewError}`, mx + 6, my + 8); }
    }
  }, [canvasRef, modules, walls, selectedWall, isDrawing, startPoint, previewPoint, previewValid, previewError, snapPoints, worldToCanvas, elements]);

  return null;
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function WallDrawingSystem({ projectId, modules, walls = [], onWallsChange, elements = [] }) {
  const canvasRef   = useRef(null);
  const [isDrawing, setIsDrawing]       = useState(false);
  const [startPoint, setStartPoint]     = useState(null);
  const [selectedWall, setSelectedWall] = useState(null);
  const [drawMode, setDrawMode]         = useState("free");
  const [previewPoint, setPreviewPoint] = useState(null);
  const [previewValid, setPreviewValid] = useState(true);
  const [previewError, setPreviewError] = useState(null);

  const snapPoints = useMemo(() => getSnapPoints(modules, walls), [modules, walls]);

  const getScale = useCallback(() => {
    if (!modules?.length) return { scale: 50, offsetX: 30, offsetY: 30 };
    const maxX = Math.max(...modules.map(m => (m.gx != null ? m.gx * GRID_UNIT : (m.position_x || 0)) + ({ "3m": 3, "6m": 6, "12m": 12 }[m.type || m.module_type || "6m"] || 6)));
    const maxY = Math.max(...modules.map(m => (m.gy != null ? m.gy * GRID_UNIT : (m.position_y || 0)) + 2.44));
    const canvas = canvasRef.current;
    if (!canvas) return { scale: 50, offsetX: 30, offsetY: 30 };
    const scale = Math.min((canvas.width - 60) / maxX, (canvas.height - 60) / maxY, 80);
    return { scale, offsetX: 30, offsetY: 30 };
  }, [modules]);

  const worldToCanvas = useCallback((x, y) => {
    const { scale, offsetX, offsetY } = getScale();
    return { cx: offsetX + x * scale, cy: offsetY + y * scale };
  }, [getScale]);

  const canvasToWorld = useCallback((cx, cy) => {
    const { scale, offsetX, offsetY } = getScale();
    return { x: (cx - offsetX) / scale, y: (cy - offsetY) / scale };
  }, [getScale]);

  const handleMouseDown = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const pt = canvasToWorld(e.clientX - rect.left, e.clientY - rect.top);
    const clicked = walls.find(w => distToSegment(pt, { x: w.start_x, y: w.start_y }, { x: w.end_x, y: w.end_y }) < 0.2);
    if (clicked) { setSelectedWall(clicked); return; }
    setIsDrawing(true); setStartPoint(pt); setSelectedWall(null);
  };

  const handleMouseMove = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const pt = canvasToWorld(e.clientX - rect.left, e.clientY - rect.top);
    if (isDrawing && startPoint) {
      const snapped = applySnapping(pt, startPoint, drawMode, snapPoints, e.shiftKey);
      setPreviewPoint(snapped);
      if (snapped.x !== startPoint.x || snapped.y !== startPoint.y) {
        const v = validateWallPlacement(startPoint, snapped, modules, walls, drawMode, elements);
        setPreviewValid(v.valid); setPreviewError(v.message);
      }
    } else {
      setPreviewPoint(pt);
    }
  };

  const handleMouseUp = () => {
    if (!isDrawing || !startPoint || !previewPoint) { setIsDrawing(false); return; }
    const v = validateWallPlacement(startPoint, previewPoint, modules, walls, drawMode, elements);
    if (!v.valid) { setIsDrawing(false); setStartPoint(null); return; }
    const { length, angle, alignment } = calcWallProps(startPoint, previewPoint);
    const matKey = "gypsum_single";
    const newWall = {
      id: `wall-${Date.now()}`,
      project_id: projectId,
      module_id: getModuleForPoint(startPoint, modules),
      start_x: startPoint.x, start_y: startPoint.y,
      end_x: previewPoint.x, end_y: previewPoint.y,
      length, thickness_mm: 100, height: 2.5,
      material: matKey, material_name: MATERIAL_CONFIG[matKey].name,
      angle, alignment, unit_cost: MATERIAL_CONFIG[matKey].cost,
      total_cost: length * 2.5 * MATERIAL_CONFIG[matKey].cost,
      is_active: true,
    };
    onWallsChange([...walls, newWall]);
    setSelectedWall(newWall);
    setIsDrawing(false); setStartPoint(null); setPreviewPoint(null);
    setPreviewValid(true); setPreviewError(null);
  };

  const handleUpdate = (w) => { onWallsChange(walls.map(x => x.id === w.id ? w : x)); setSelectedWall(w); };
  const handleDelete = () => { onWallsChange(walls.filter(x => x.id !== selectedWall.id)); setSelectedWall(null); };
  const handleDuplicate = () => {
    if (!selectedWall) return;
    const dx = selectedWall.end_x - selectedWall.start_x, dy = selectedWall.end_y - selectedWall.start_y;
    const len = Math.hypot(dx, dy); const ox = (-dy / len) * 0.5, oy = (dx / len) * 0.5;
    onWallsChange([...walls, { ...selectedWall, id: `wall-${Date.now()}`, start_x: selectedWall.start_x + ox, start_y: selectedWall.start_y + oy, end_x: selectedWall.end_x + ox, end_y: selectedWall.end_y + oy }]);
  };

  return (
    <div className="space-y-3">
      <ProtectedZonesLegend />

      {/* Mode toolbar */}
      <div className="bg-slate-900/50 border border-slate-700/40 rounded-lg p-3 space-y-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-semibold text-slate-400">Zeichenmodus:</span>
          {[{ id: "free", label: "Frei" }, { id: "horizontal", label: "Horizontal" }, { id: "vertical", label: "Vertikal" }].map(m => (
            <button key={m.id} onClick={() => setDrawMode(m.id)}
              className={`px-2.5 py-1 rounded text-xs font-medium transition-all ${drawMode === m.id ? "bg-amber-400/15 text-amber-400 border border-amber-500/30" : "bg-slate-800/40 text-slate-400 border border-slate-700/30 hover:text-slate-300"}`}>
              {m.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 text-[11px] text-slate-500">
          <Zap className="w-3 h-3" /><span>Klick = Start · Ziehen = Vorschau · Loslassen = Wand</span>
          <span className="ml-auto text-amber-500/70">SHIFT = H/V-Snap</span>
        </div>
      </div>

      {/* Canvas */}
      <div className="bg-slate-900/70 border border-slate-700/50 rounded-lg overflow-hidden">
        <canvas ref={canvasRef} width={620} height={400}
          className="w-full border-b border-slate-700/30 cursor-crosshair bg-slate-950"
          onMouseDown={handleMouseDown} onMouseMove={handleMouseMove} onMouseUp={handleMouseUp}
          onMouseLeave={() => { setIsDrawing(false); setPreviewPoint(null); }} />
        <CanvasRenderer canvasRef={canvasRef} modules={modules} walls={walls} selectedWall={selectedWall}
          isDrawing={isDrawing} startPoint={startPoint} previewPoint={previewPoint}
          previewValid={previewValid} previewError={previewError}
          snapPoints={snapPoints} worldToCanvas={worldToCanvas} elements={elements} />

        {/* Wall list */}
        <div className="p-3 max-h-44 overflow-y-auto space-y-1 bg-slate-900/50">
          {walls.length === 0
            ? <p className="text-[11px] text-slate-500 italic">Noch keine Wände gezeichnet</p>
            : walls.map(w => (
              <button key={w.id} onClick={() => setSelectedWall(w)}
                className={`w-full text-left px-2.5 py-1.5 rounded text-xs transition-all ${selectedWall?.id === w.id ? "bg-amber-400/15 text-amber-300 border border-amber-500/30" : "bg-slate-800/40 text-slate-400 hover:text-slate-300 border border-slate-700/30"}`}>
                <span className="font-medium">{w.material_name}</span>
                <span className="text-slate-500 ml-2">{w.length.toFixed(2)}m · €{w.total_cost.toFixed(0)}</span>
              </button>
            ))
          }
        </div>
      </div>

      {selectedWall && (
        <WallPropertiesPanel wall={selectedWall} onUpdate={handleUpdate} onDelete={handleDelete} onDuplicate={handleDuplicate} />
      )}
    </div>
  );
}