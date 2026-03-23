/**
 * GrundrissView — one combined floor plan for all modules.
 * Renders the overall outer boundary + module seam lines as internal divisions.
 * Doors, windows and inner walls are overlaid on top.
 */
import React, { useMemo } from "react";
import { getModuleDef, getBoundingBox } from "@/hooks/useModuleLayout";

const GRID_UNIT = 0.5; // m per grid cell
const WALL_T = 0.12;   // wall thickness m
const H_CONTAINER = 2.59;

const SVG_W = 680;
const SVG_H = 400;
const PAD = 72;

const FLOOR_COLORS = {
  standard_sperrholz: "#1e1508",
  vinyl: "#111b28",
  epoxidharz: "#071610",
  fliesen: "#0e131c",
};

const USAGE_LABELS = {
  buero: "Büro", lager: "Lager", wohnen: "Wohnen",
  sanitaer: "Sanitär", technik: "Technik",
};

function gToM(g) { return g * GRID_UNIT; }

export default function GrundrissView({ config, elements, modules }) {
  // ── Bounding box of all modules ─────────────────────────────────────────────
  const bbox = useMemo(() => getBoundingBox(modules || []), [modules]);
  const totalL = bbox.maxX - bbox.minX;
  const totalW = bbox.maxY - bbox.minY;

  const scale = useMemo(() => {
    const sx = (SVG_W - PAD * 2) / Math.max(totalL, 1);
    const sy = (SVG_H - PAD * 2) / Math.max(totalW, 1);
    return Math.min(sx, sy, 80);
  }, [totalL, totalW]);

  const fW = totalL * scale;
  const fH = totalW * scale;
  const ox = (SVG_W - fW) / 2;
  const oy = (SVG_H - fH) / 2;
  const wt = WALL_T * scale;

  // ── Module seams: vertical/horizontal lines between touching modules ─────────
  // For each module, compute its SVG rect
  const moduleRects = useMemo(() => (modules || []).map(m => {
    const def = getModuleDef(m);
    const mx = ox + (gToM(m.gx) - bbox.minX) * scale;
    const my = oy + (gToM(m.gy) - bbox.minY) * scale;
    const mw = def.length * scale;
    const mh = def.width * scale;
    return { m, def, mx, my, mw, mh };
  }), [modules, ox, oy, scale, bbox]);

  // Seam lines = module boundaries that are NOT on the outer edge
  const seams = useMemo(() => {
    const lines = [];
    for (const r of moduleRects) {
      // Right edge
      const rx = r.mx + r.mw;
      if (rx < ox + fW - 1) lines.push({ x1: rx, y1: r.my, x2: rx, y2: r.my + r.mh, dir: "v" });
      // Bottom edge
      const by = r.my + r.mh;
      if (by < oy + fH - 1) lines.push({ x1: r.mx, y1: by, x2: r.mx + r.mw, y2: by, dir: "h" });
    }
    return lines;
  }, [moduleRects, ox, oy, fW, fH]);

  // ── Inner walls (evenly distributed across total length) ───────────────────
  const innerWallCount = Math.min(config.inner_walls_count || 0, 8);
  const innerWalls = useMemo(() => {
    if (!innerWallCount) return [];
    const spacing = totalL / (innerWallCount + 1);
    return Array.from({ length: innerWallCount }, (_, i) => spacing * (i + 1));
  }, [innerWallCount, totalL]);

  // ── Rooms: spaces created by inner walls across the full span ───────────────
  const rooms = useMemo(() => {
    const xs = [0, ...innerWalls, totalL];
    return xs.slice(0, -1).map((x0, i) => ({
      x0, x1: xs[i + 1],
      roomL: xs[i + 1] - x0,
      roomW: totalW - WALL_T * 2,
      area: (xs[i + 1] - x0) * (totalW - WALL_T * 2),
      index: i,
    }));
  }, [innerWalls, totalL, totalW]);

  const doors = (elements || []).filter(e => e.kind === "door");
  const windows = (elements || []).filter(e => e.kind === "window");
  const floorColor = FLOOR_COLORS[config.floor_material] || "#111b28";

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">Grundriss — Gesamtprojekt</h3>
          <p className="text-[10px] text-slate-500 mt-0.5">
            {(modules || []).length} Modul{(modules || []).length !== 1 ? "e" : ""} · {totalL.toFixed(2)} × {totalW.toFixed(2)} m gesamt
          </p>
        </div>
        <div className="flex gap-3 text-[10px] text-slate-500">
          <span>🚪 {doors.length}</span>
          <span>🪟 {windows.length}</span>
          <span>🧱 {innerWallCount} IW</span>
        </div>
      </div>

      {/* SVG floor plan */}
      <div className="bg-slate-950 border border-slate-700/50 rounded-xl overflow-hidden">
        <svg viewBox={`0 0 ${SVG_W} ${SVG_H}`} className="w-full" style={{ maxHeight: 420 }}>
          <defs>
            <pattern id="gFloor" patternUnits="userSpaceOnUse" width="8" height="8">
              <rect width="8" height="8" fill={floorColor} />
              <line x1="0" y1="8" x2="8" y2="0" stroke="#ffffff06" strokeWidth="0.5" />
            </pattern>
            <pattern id="gWall" patternUnits="userSpaceOnUse" width="4" height="4">
              <rect width="4" height="4" fill="#263040" />
              <line x1="0" y1="4" x2="4" y2="0" stroke="#3a4f65" strokeWidth="0.8" />
            </pattern>
          </defs>

          <rect width={SVG_W} height={SVG_H} fill="#060d18" />

          {/* ── Floor fill ────────────────────────────────────────────── */}
          <rect x={ox + wt} y={oy + wt} width={fW - wt * 2} height={fH - wt * 2}
            fill="url(#gFloor)" />

          {/* ── Module seam lines (dashed, inside floor) ──────────────── */}
          {seams.map((s, i) => (
            <line key={i} x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2}
              stroke="#2e4a66" strokeWidth="1.5" strokeDasharray="5 3" opacity="0.7" />
          ))}

          {/* ── Inner walls ───────────────────────────────────────────── */}
          {innerWalls.map((xPos, i) => {
            const sx = ox + xPos * scale;
            return (
              <g key={i}>
                <rect x={sx - wt / 2} y={oy + wt} width={wt} height={fH - wt * 2}
                  fill="url(#gWall)" stroke="#475569" strokeWidth="0.5" />
              </g>
            );
          })}

          {/* ── Room labels ───────────────────────────────────────────── */}
          {rooms.map((room) => {
            const rx = ox + room.x0 * scale + wt;
            const rw = room.roomL * scale - (room.index < rooms.length - 1 ? wt / 2 : 0);
            const rh = fH - wt * 2;
            const cx = rx + rw / 2;
            const cy = oy + wt + rh / 2;
            const label = rooms.length === 1
              ? (USAGE_LABELS[config.usage_type] || "Hauptraum")
              : `Raum ${room.index + 1}`;
            return (
              <g key={room.index}>
                <text x={cx} y={cy - 6} textAnchor="middle"
                  fontSize={Math.min(12, rw * 0.11)} fill="#94a3b8"
                  fontFamily="sans-serif" fontWeight="600" opacity="0.85">{label}</text>
                <text x={cx} y={cy + 9} textAnchor="middle"
                  fontSize={Math.min(9, rw * 0.085)} fill="#64748b"
                  fontFamily="monospace">{room.area.toFixed(1)} m²</text>
              </g>
            );
          })}

          {/* ── Outer walls ───────────────────────────────────────────── */}
          {/* Top */}
          <rect x={ox} y={oy} width={fW} height={wt} fill="url(#gWall)" stroke="#4a5f78" strokeWidth="0.5" />
          {/* Bottom */}
          <rect x={ox} y={oy + fH - wt} width={fW} height={wt} fill="url(#gWall)" stroke="#4a5f78" strokeWidth="0.5" />
          {/* Left */}
          <rect x={ox} y={oy} width={wt} height={fH} fill="url(#gWall)" stroke="#4a5f78" strokeWidth="0.5" />
          {/* Right */}
          <rect x={ox + fW - wt} y={oy} width={wt} height={fH} fill="url(#gWall)" stroke="#4a5f78" strokeWidth="0.5" />

          {/* ── Windows on bottom wall ────────────────────────────────── */}
          {windows.filter(e => e.wall === "bottom").map((el) => {
            const elW = ((el.width_mm || 1000) / 1000) * scale;
            const sx = ox + el.pos * scale - elW / 2;
            return (
              <g key={el.id}>
                <rect x={sx} y={oy + fH - wt} width={elW} height={wt} fill="#060d18" />
                <rect x={sx + 1} y={oy + fH - wt + 1} width={elW - 2} height={wt - 2}
                  fill="#7dd3fc" opacity="0.4" stroke="#38bdf8" strokeWidth="1.2" />
                <line x1={sx + elW / 2} y1={oy + fH - wt} x2={sx + elW / 2} y2={oy + fH}
                  stroke="#38bdf8" strokeWidth="0.6" opacity="0.5" />
              </g>
            );
          })}
          {/* Windows on top wall */}
          {windows.filter(e => e.wall === "top").map((el) => {
            const elW = ((el.width_mm || 1000) / 1000) * scale;
            const sx = ox + el.pos * scale - elW / 2;
            return (
              <g key={el.id}>
                <rect x={sx} y={oy} width={elW} height={wt} fill="#060d18" />
                <rect x={sx + 1} y={oy + 1} width={elW - 2} height={wt - 2}
                  fill="#7dd3fc" opacity="0.4" stroke="#38bdf8" strokeWidth="1.2" />
              </g>
            );
          })}
          {/* Windows on left wall */}
          {windows.filter(e => e.wall === "left").map((el) => {
            const elH = ((el.width_mm || 1000) / 1000) * scale;
            const sy = oy + el.pos * scale - elH / 2;
            return (
              <g key={el.id}>
                <rect x={ox} y={sy} width={wt} height={elH} fill="#060d18" />
                <rect x={ox + 1} y={sy + 1} width={wt - 2} height={elH - 2}
                  fill="#7dd3fc" opacity="0.4" stroke="#38bdf8" strokeWidth="1.2" />
              </g>
            );
          })}
          {/* Windows on right wall */}
          {windows.filter(e => e.wall === "right").map((el) => {
            const elH = ((el.width_mm || 1000) / 1000) * scale;
            const sy = oy + el.pos * scale - elH / 2;
            return (
              <g key={el.id}>
                <rect x={ox + fW - wt} y={sy} width={wt} height={elH} fill="#060d18" />
                <rect x={ox + fW - wt + 1} y={sy + 1} width={wt - 2} height={elH - 2}
                  fill="#7dd3fc" opacity="0.4" stroke="#38bdf8" strokeWidth="1.2" />
              </g>
            );
          })}

          {/* ── Doors on bottom wall ──────────────────────────────────── */}
          {doors.filter(e => e.wall === "bottom").map((el) => {
            const dW = ((el.width_mm || 900) / 1000) * scale;
            const sx = ox + el.pos * scale - dW / 2;
            const hx = el.hinge_side === "right" ? sx + dW : sx;
            const ex = el.hinge_side === "right" ? sx : sx + dW;
            const arcY = oy + fH - dW;
            return (
              <g key={el.id}>
                <rect x={sx} y={oy + fH - wt} width={dW} height={wt} fill="#060d18" />
                <rect x={sx} y={oy + fH - wt} width={dW} height={wt} fill="#f59e0b" opacity="0.15" />
                <line x1={sx} y1={oy + fH - wt} x2={sx + dW} y2={oy + fH - wt} stroke="#f59e0b" strokeWidth="1.2" />
                {/* Door leaf + swing arc */}
                <line x1={hx} y1={oy + fH} x2={ex} y2={arcY} stroke="#f59e0b" strokeWidth="1" opacity="0.8" />
                <path d={`M ${hx} ${oy + fH} A ${dW} ${dW} 0 0 ${el.hinge_side === "right" ? 0 : 1} ${ex} ${arcY}`}
                  fill="none" stroke="#f59e0b" strokeWidth="0.7" strokeDasharray="3 2" opacity="0.5" />
              </g>
            );
          })}
          {/* Doors on top wall */}
          {doors.filter(e => e.wall === "top").map((el) => {
            const dW = ((el.width_mm || 900) / 1000) * scale;
            const sx = ox + el.pos * scale - dW / 2;
            return (
              <g key={el.id}>
                <rect x={sx} y={oy} width={dW} height={wt} fill="#060d18" />
                <rect x={sx} y={oy} width={dW} height={wt} fill="#f59e0b" opacity="0.15" />
                <line x1={sx} y1={oy + wt} x2={sx + dW} y2={oy + wt} stroke="#f59e0b" strokeWidth="1.2" />
              </g>
            );
          })}

          {/* ── Outer border ──────────────────────────────────────────── */}
          <rect x={ox} y={oy} width={fW} height={fH} fill="none" stroke="#4a5f78" strokeWidth="2" />

          {/* Corner marks */}
          {[[ox, oy], [ox + fW, oy], [ox, oy + fH], [ox + fW, oy + fH]].map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r={3.5} fill="#1e293b" stroke="#64748b" strokeWidth="1" />
          ))}

          {/* ── Dimensions ────────────────────────────────────────────── */}
          {/* Horizontal */}
          <line x1={ox} y1={oy + fH + 22} x2={ox + fW} y2={oy + fH + 22} stroke="#475569" strokeWidth="0.8" />
          <line x1={ox} y1={oy + fH + 18} x2={ox} y2={oy + fH + 26} stroke="#475569" strokeWidth="0.8" />
          <line x1={ox + fW} y1={oy + fH + 18} x2={ox + fW} y2={oy + fH + 26} stroke="#475569" strokeWidth="0.8" />
          <text x={ox + fW / 2} y={oy + fH + 38} textAnchor="middle" fontSize="10"
            fill="#94a3b8" fontFamily="monospace" fontWeight="600">{totalL.toFixed(2)} m</text>

          {/* Vertical */}
          <line x1={ox - 22} y1={oy} x2={ox - 22} y2={oy + fH} stroke="#475569" strokeWidth="0.8" />
          <line x1={ox - 26} y1={oy} x2={ox - 18} y2={oy} stroke="#475569" strokeWidth="0.8" />
          <line x1={ox - 26} y1={oy + fH} x2={ox - 18} y2={oy + fH} stroke="#475569" strokeWidth="0.8" />
          <text x={ox - 38} y={oy + fH / 2} textAnchor="middle" fontSize="10"
            fill="#94a3b8" fontFamily="monospace" fontWeight="600"
            transform={`rotate(-90, ${ox - 38}, ${oy + fH / 2})`}>{totalW.toFixed(2)} m</text>

          {/* ── North indicator ───────────────────────────────────────── */}
          <g transform={`translate(${SVG_W - 28}, 24)`}>
            <circle cx={0} cy={0} r={12} fill="#0f172a" stroke="#293548" strokeWidth="1" />
            <polygon points="0,-8 3,1 0,-1 -3,1" fill="#f59e0b" />
            <polygon points="0,8 3,1 0,1 -3,1" fill="#293548" />
            <text x={0} y={-14} textAnchor="middle" fontSize="7" fill="#f59e0b" fontFamily="sans-serif" fontWeight="700">N</text>
          </g>

          {/* ── Legend ────────────────────────────────────────────────── */}
          <g transform={`translate(${ox}, ${SVG_H - 12})`}>
            {[
              { color: "#38bdf8", opacity: 0.45, label: "Fenster" },
              { color: "#f59e0b", opacity: 0.45, label: "Tür" },
              { color: "#263040", opacity: 1,    label: "Wand" },
              { color: "#2e4a66", opacity: 0.8,  label: "Modulfuge" },
            ].map(({ color, opacity, label }, i) => (
              <g key={i} transform={`translate(${i * 85}, 0)`}>
                <rect width={10} height={7} rx={1} fill={color} opacity={opacity} />
                <text x={13} y={7} fontSize="7.5" fill="#64748b" fontFamily="sans-serif">{label}</text>
              </g>
            ))}
          </g>
        </svg>
      </div>

      {/* Module + room summary strip */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {(modules || []).map((m, idx) => {
          const def = getModuleDef(m);
          return (
            <div key={m.id} className="shrink-0 bg-slate-900/60 border border-slate-700/40 rounded-lg px-3 py-2 text-center min-w-[80px]">
              <p className="text-[9px] text-slate-500 font-mono">M{idx + 1}</p>
              <p className="text-xs font-bold text-amber-400 font-mono">{(def.length * def.width).toFixed(1)} m²</p>
              <p className="text-[9px] text-slate-600 font-mono">{def.length}×{def.width}</p>
            </div>
          );
        })}
        {rooms.length > 1 && rooms.map((room) => (
          <div key={`r${room.index}`} className="shrink-0 bg-slate-900/60 border border-indigo-700/30 rounded-lg px-3 py-2 text-center min-w-[80px]">
            <p className="text-[9px] text-slate-500">Raum {room.index + 1}</p>
            <p className="text-xs font-bold text-indigo-400 font-mono">{room.area.toFixed(1)} m²</p>
            <p className="text-[9px] text-slate-600 font-mono">{room.roomL.toFixed(2)} m</p>
          </div>
        ))}
      </div>
    </div>
  );
}