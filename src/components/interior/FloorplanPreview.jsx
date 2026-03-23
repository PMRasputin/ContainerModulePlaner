import React, { useMemo } from "react";
import { getInteriorDimensions, getAllWallSplits, ROOM_LABELS, FLOOR_MATERIALS } from "./interiorCalculator";
import { getBoundingBox, getModuleDef } from "@/hooks/useModuleLayout";

const SVG_W = 640;
const SVG_H = 310;
const PADDING = 38;
const WALL_T = 13;

const FLOOR_COLORS = {
  vinyl:      "#312e81",
  laminat:    "#44403c",
  industrial: "#374151",
  tiles:      "#1e3a5f",
  wood_look:  "#3b2106",
};

const ROOM_FILLS = [
  "#1a2744", "#142236", "#101c2e", "#0d182a", "#0a1424",
];

const MODULE_COLORS = ["#f59e0b", "#6366f1", "#4ade80"];

function Desk({ x, y, w = 34, h = 20 }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={2} fill="#2d4a6b" stroke="#4a90d9" strokeWidth={1} />
      <rect x={x + w * 0.2} y={y + h + 1} width={w * 0.6} height={9} rx={2} fill="#243d5c" stroke="#4a90d9" strokeWidth={0.8} />
    </g>
  );
}

function Shelf({ x, y, w = 8, h = 38 }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={1} fill="#1e3a5f" stroke="#3b6b99" strokeWidth={1} />
      {[0.25, 0.5, 0.75].map((p, i) => (
        <line key={i} x1={x} y1={y + h * p} x2={x + w} y2={y + h * p} stroke="#3b6b99" strokeWidth={0.8} />
      ))}
    </g>
  );
}

function Cabinet({ x, y, s = 22 }) {
  return (
    <g>
      <rect x={x} y={y} width={s} height={s} rx={2} fill="#1e3547" stroke="#4a7c9b" strokeWidth={1} />
      <line x1={x + s / 2} y1={y} x2={x + s / 2} y2={y + s} stroke="#4a7c9b" strokeWidth={0.8} />
      <circle cx={x + s * 0.35} cy={y + s / 2} r={1.5} fill="#4a7c9b" />
      <circle cx={x + s * 0.65} cy={y + s / 2} r={1.5} fill="#4a7c9b" />
    </g>
  );
}

function Kitchen({ x, y, w = 42, h = 14 }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={2} fill="#2a3d2e" stroke="#4a9b5a" strokeWidth={1} />
      <circle cx={x + w * 0.25} cy={y + h / 2} r={3} fill="none" stroke="#4a9b5a" strokeWidth={1} />
      <circle cx={x + w * 0.55} cy={y + h / 2} r={2.5} fill="none" stroke="#4a9b5a" strokeWidth={1} />
      <rect x={x + w * 0.72} y={y + 3} width={w * 0.2} height={h - 6} rx={1} fill="#1e3226" stroke="#4a9b5a" strokeWidth={0.8} />
    </g>
  );
}

function Bed({ x, y, w = 40, h = 28 }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={3} fill="#2d1e3e" stroke="#7c4dbd" strokeWidth={1} />
      <rect x={x + 2} y={y + 2} width={w * 0.3} height={h - 4} rx={2} fill="#3d2a52" stroke="#7c4dbd" strokeWidth={0.8} />
      <ellipse cx={x + w * 0.6} cy={y + h / 2} rx={w * 0.2} ry={h * 0.3} fill="#241735" stroke="#7c4dbd" strokeWidth={0.8} />
    </g>
  );
}

function Sink({ x, y, s = 16 }) {
  return (
    <g>
      <rect x={x} y={y} width={s} height={s} rx={2} fill="#1e3b4a" stroke="#38bdf8" strokeWidth={1} />
      <ellipse cx={x + s / 2} cy={y + s / 2 + 1} rx={s * 0.35} ry={s * 0.3} fill="none" stroke="#38bdf8" strokeWidth={0.8} />
      <circle cx={x + s / 2} cy={y + s / 2 + 1} r={1.5} fill="#38bdf8" />
    </g>
  );
}

function WC({ x, y }) {
  return (
    <g>
      <rect x={x} y={y} width={14} height={18} rx={3} fill="#1e3b4a" stroke="#38bdf8" strokeWidth={1} />
      <ellipse cx={x + 7} cy={y + 11} rx={5} ry={6} fill="#162e3a" stroke="#38bdf8" strokeWidth={0.8} />
    </g>
  );
}

function Shower({ x, y, s = 24 }) {
  return (
    <g>
      <rect x={x} y={y} width={s} height={s} rx={2} fill="#1e3b4a" stroke="#38bdf8" strokeWidth={1} />
      {[0, 1, 2].map(i => [0, 1, 2].map(j => (
        <circle key={`${i}-${j}`} cx={x + 4 + i * 8} cy={y + 4 + j * 8} r={1} fill="#38bdf8" opacity={0.6} />
      )))}
    </g>
  );
}

function DoorSwing({ x, y, interiorH }) {
  const r = interiorH * 0.18;
  return (
    <g>
      <path d={`M ${x} ${y} L ${x + r} ${y} A ${r} ${r} 0 0 0 ${x} ${y + r}`}
        fill="rgba(251,191,36,0.06)" stroke="#f59e0b" strokeWidth={0.8} strokeDasharray="3 2" />
      <line x1={x} y1={y} x2={x + r} y2={y} stroke="#f59e0b" strokeWidth={1.5} />
    </g>
  );
}

function WindowMarker({ x, y, length }) {
  const segs = Math.max(2, Math.floor(length / 20));
  const segW = length / segs;
  return (
    <g>
      <rect x={x} y={y - 2} width={length} height={6} fill="#7dd3fc" fillOpacity={0.15} stroke="#38bdf8" strokeWidth={1} />
      {Array.from({ length: segs - 1 }, (_, i) => (
        <line key={i} x1={x + segW * (i + 1)} y1={y - 2} x2={x + segW * (i + 1)} y2={y + 4}
          stroke="#38bdf8" strokeWidth={0.7} />
      ))}
    </g>
  );
}

function placeFurniture(config, rooms, scale) {
  const items = [];
  const desks = config.desks_count || 0;
  const shelves = config.shelves_count || 0;
  const cabinets = config.cabinets_count || 0;

  const mainRoom = rooms[0];
  const hasSecondRoom = rooms.length > 1;
  const secondRoom = hasSecondRoom ? rooms[1] : mainRoom;

  if (config.has_kitchen) {
    const r = secondRoom;
    items.push(<Kitchen key="kitchen" x={r.x + r.w * 0.05} y={r.y + 4} w={Math.min(r.w * 0.9, 50)} h={12} />);
  }

  if (config.has_bed) {
    const r = hasSecondRoom ? secondRoom : mainRoom;
    items.push(<Bed key="bed" x={r.x + r.w * 0.5} y={r.y + r.h * 0.2} w={Math.min(r.w * 0.42, 42)} h={Math.min(r.h * 0.5, 28)} />);
  }

  for (let i = 0; i < Math.min(desks, 5); i++) {
    const dw = Math.min(mainRoom.w * 0.15, 34);
    const spacing = mainRoom.w / (Math.min(desks, 5) + 1);
    items.push(<Desk key={`desk-${i}`} x={mainRoom.x + spacing * (i + 1) - dw / 2} y={mainRoom.y + 5} w={dw} h={Math.min(dw * 0.55, 18)} />);
  }

  for (let i = 0; i < Math.min(shelves, 4); i++) {
    const sh = mainRoom.h / (Math.min(shelves, 4) + 1);
    items.push(<Shelf key={`shelf-${i}`} x={mainRoom.x + mainRoom.w - 10} y={mainRoom.y + sh * (i + 1) - 18} w={8} h={Math.min(sh * 0.6, 36)} />);
  }

  for (let i = 0; i < Math.min(cabinets, 4); i++) {
    const r = i < 2 ? mainRoom : secondRoom;
    const s = Math.min(r.h * 0.28, 22);
    const sp = r.h / (Math.min(cabinets, 2) + 1);
    items.push(<Cabinet key={`cabinet-${i}`} x={r.x + 3} y={r.y + sp * ((i % 2) + 1) - s / 2} s={s} />);
  }

  const sanRoom = rooms[rooms.length - 1];
  let sanX = sanRoom.x + sanRoom.w - 40;
  let sanY = sanRoom.y + sanRoom.h - 25;
  if (config.has_sink)   { items.push(<Sink   key="sink"   x={sanX}      y={sanY}      s={16} />); sanX -= 20; }
  if (config.has_wc)     { items.push(<WC     key="wc"     x={sanX}      y={sanRoom.y + 4} />);     sanX -= 18; }
  if (config.has_shower) { items.push(<Shower key="shower" x={sanRoom.x + sanRoom.w - 28} y={sanRoom.y + 5} s={22} />); }

  return items;
}

// ── Main component ─────────────────────────────────────────────────────────────
export default function FloorplanPreview({ config, modules = [], elements = [] }) {
  // Derive real building dimensions from modules when available
  const { totalLength, totalWidth } = useMemo(() => {
    if (!modules || modules.length === 0) return { totalLength: null, totalWidth: null };
    const bbox = getBoundingBox(modules);
    return {
      totalLength: Math.round((bbox.maxX - bbox.minX) * 100) / 100,
      totalWidth:  Math.round((bbox.maxY - bbox.minY) * 100) / 100,
    };
  }, [modules]);

  // Use module-derived dims if available, otherwise fall back to config
  const effectiveConfig = useMemo(() => {
    if (!totalLength || !totalWidth) return config;
    return { ...config, container_size: "sonder", custom_length: totalLength, custom_width: totalWidth };
  }, [config, totalLength, totalWidth]);

  const dims   = getInteriorDimensions(effectiveConfig);
  const splits = getAllWallSplits(effectiveConfig.room_layout, effectiveConfig.extra_inner_walls);
  const labels = ROOM_LABELS[effectiveConfig.room_layout] || ["Hauptraum"];

  const availW = SVG_W - 2 * PADDING;
  const availH = SVG_H - 2 * PADDING - 30;
  const scale  = Math.min(availW / dims.length, availH / dims.width);
  const cW     = dims.length * scale;
  const cH     = dims.width  * scale;
  const cX     = PADDING + (availW - cW) / 2;
  const cY     = PADDING + (availH - cH) / 2;
  const wT     = Math.max(8, Math.min(WALL_T, cH * 0.09));

  const iX = cX + wT;
  const iY = cY + wT;
  const iW = cW - 2 * wT;
  const iH = cH - 2 * wT;

  const floorColor = FLOOR_COLORS[effectiveConfig.floor_material] || "#1e293b";

  // Room zones
  const allSplits = [0, ...splits, 1];
  const rooms = allSplits.slice(0, -1).map((start, i) => ({
    x: iX + iW * start,
    y: iY,
    w: iW * (allSplits[i + 1] - start),
    h: iH,
    label: labels[i] || `Raum ${i + 1}`,
    fill: ROOM_FILLS[i % ROOM_FILLS.length],
  }));

  // Module boundary lines (drawn inside the building footprint)
  const moduleBoundaries = useMemo(() => {
    if (!modules || modules.length <= 1 || !totalLength) return [];
    const bbox = getBoundingBox(modules);
    const lines = [];
    // Collect unique X splits between modules (vertical joins in X axis)
    const xSplits = new Set();
    for (const m of modules) {
      const def = getModuleDef(m);
      const mEndX = m.gx * 0.5 + def.length;
      if (mEndX > bbox.minX && mEndX < bbox.maxX) xSplits.add(mEndX);
    }
    for (const xm of xSplits) {
      const ratio = (xm - bbox.minX) / (bbox.maxX - bbox.minX);
      const sx = iX + iW * ratio;
      lines.push({ x1: sx, y1: iY, x2: sx, y2: iY + iH, key: `mx-${xm}` });
    }
    return lines;
  }, [modules, totalLength, iX, iY, iW, iH]);

  // Openings from placed elements (windows & doors on front wall)
  const frontOpenings = useMemo(() => {
    if (!elements || elements.length === 0 || !totalLength) return [];
    const bbox = modules && modules.length > 0 ? getBoundingBox(modules) : null;
    if (!bbox) return [];
    const totalL = bbox.maxX - bbox.minX;
    return elements
      .filter(e => e.wall === "bottom")
      .map(e => ({
        ...e,
        svgX: iX + (e.pos / totalL) * iW,
        isWindow: e.kind === "window",
      }));
  }, [elements, modules, iX, iW, totalLength]);

  const numWindows = Math.max(0, Math.min(8, Math.floor(iW / 60)));
  const windowSpacing = iW / (numWindows + 1);
  const windowLen = Math.min(40, windowSpacing * 0.55);
  const doorGap = Math.min(iH * 0.32, 28);

  return (
    <div className="w-full bg-slate-900/50 rounded-2xl border border-slate-700/50 p-4 backdrop-blur-sm">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Grundriss-Vorschau</span>
        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-500">{dims.floorArea?.toFixed(1) || "—"} m² Grundfläche</span>
          <span className="text-xs text-amber-400 font-mono">{dims.length.toFixed(2)}m × {dims.width.toFixed(2)}m</span>
        </div>
      </div>

      <svg viewBox={`0 0 ${SVG_W} ${SVG_H}`} className="w-full">
        {/* Shadow */}
        <ellipse cx={cX + cW / 2} cy={cY + cH + 10} rx={cW * 0.48} ry={7} fill="#0f172a" opacity={0.5} />

        {/* Outer container walls */}
        <rect x={cX} y={cY} width={cW} height={cH} rx={3} fill="#293548" stroke="#475569" strokeWidth={2} />

        {/* Floor per room */}
        {rooms.map((room, i) => (
          <rect key={i} x={room.x} y={room.y} width={room.w} height={room.h}
            fill={i === 0 ? floorColor : room.fill} opacity={0.85} />
        ))}

        {/* Floor texture lines */}
        {Array.from({ length: Math.floor(iH / 16) }, (_, i) => (
          <line key={`hf-${i}`} x1={iX} y1={iY + 16 * (i + 1)} x2={iX + iW} y2={iY + 16 * (i + 1)}
            stroke="#ffffff" strokeWidth={0.3} opacity={0.06} />
        ))}

        {/* Room dividers */}
        {splits.map((s, i) => {
          const wx = iX + iW * s;
          return (
            <g key={`wall-${i}`}>
              <rect x={wx - 3} y={iY} width={6} height={iH} fill="#334155" />
              <line x1={wx} y1={iY} x2={wx} y2={iY + iH} stroke="#64748b" strokeWidth={1} />
            </g>
          );
        })}

        {/* Extra inner walls */}
        {getAllWallSplits(effectiveConfig.room_layout, effectiveConfig.extra_inner_walls)
          .filter((_, idx) => idx >= (ROOM_LABELS[effectiveConfig.room_layout]?.length - 1 || 0))
          .map((s, i) => {
            const wx = iX + iW * s;
            return (
              <line key={`extra-${i}`} x1={wx} y1={iY} x2={wx} y2={iY + iH}
                stroke="#f59e0b" strokeWidth={1.5} strokeDasharray="5 3" opacity={0.5} />
            );
          })}

        {/* Module boundaries (seam lines) */}
        {moduleBoundaries.map(l => (
          <line key={l.key} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2}
            stroke="#f59e0b" strokeWidth={2.5} strokeDasharray="4 3" opacity={0.5} />
        ))}

        {/* Top wall (north) line */}
        <line x1={cX} y1={cY} x2={cX + cW} y2={cY} stroke="#f59e0b" strokeWidth={2.5} />

        {/* Placed openings from elements (front wall) */}
        {frontOpenings.length > 0 ? (
          frontOpenings.map(el =>
            el.isWindow ? (
              <WindowMarker key={el.id} x={el.svgX - 15} y={cY + wT / 2 - 1} length={30} />
            ) : (
              <g key={el.id}>
                <rect x={el.svgX - 10} y={cY + cH - wT} width={20} height={wT + 1} fill="#293548" />
                <DoorSwing x={el.svgX} y={iY + iH} interiorH={iH} />
              </g>
            )
          )
        ) : (
          /* Fallback: auto-generate windows based on size */
          Array.from({ length: numWindows }, (_, i) => (
            <WindowMarker key={`win-${i}`}
              x={iX + windowSpacing * (i + 1) - windowLen / 2}
              y={cY + wT / 2 - 1}
              length={windowLen} />
          ))
        )}

        {/* Door on bottom-left (if no placed doors) */}
        {frontOpenings.filter(e => !e.isWindow).length === 0 && (
          <>
            <rect x={iX + 6} y={cY + cH - wT} width={doorGap} height={wT + 1} fill="#293548" />
            <DoorSwing x={iX + 6 + doorGap} y={iY + iH} interiorH={iH} />
            <line x1={iX + 6} y1={cY + cH - wT - 1} x2={iX + 6 + doorGap} y2={cY + cH - wT - 1}
              stroke="#f59e0b" strokeWidth={1} strokeDasharray="3 2" />
          </>
        )}

        {/* Room labels */}
        {rooms.map((room, i) => (
          <text key={i}
            x={room.x + room.w / 2}
            y={room.y + room.h / 2 + (effectiveConfig.has_kitchen || effectiveConfig.has_bed ? -room.h * 0.22 : 0)}
            textAnchor="middle" fontSize={Math.max(8, Math.min(11, room.w * 0.12))}
            fill="#64748b" fontFamily="monospace" opacity={0.8}>
            {room.label}
          </text>
        ))}

        {/* Furniture */}
        {placeFurniture(effectiveConfig, rooms, scale)}

        {/* Module count badge */}
        {modules.length > 1 && (
          <g>
            <rect x={cX + 4} y={cY + 4} width={38} height={13} rx={3}
              fill="#f59e0b" fillOpacity={0.2} stroke="#f59e0b" strokeOpacity={0.5} strokeWidth={0.8} />
            <text x={cX + 23} y={cY + 13} textAnchor="middle" fontSize={7}
              fill="#f59e0b" fontFamily="monospace" fontWeight="700">
              {modules.length} Module
            </text>
          </g>
        )}

        {/* Compass rose */}
        <g transform={`translate(${cX + cW + 14}, ${cY + 10})`}>
          <circle r={10} fill="none" stroke="#334155" strokeWidth={1} />
          <text x={0} y={-4} textAnchor="middle" fontSize="7" fill="#64748b">N</text>
          <line x1={0} y1={-8} x2={0} y2={-3} stroke="#f59e0b" strokeWidth={1.5} />
          <line x1={0} y1={3} x2={0} y2={8} stroke="#475569" strokeWidth={1} />
        </g>

        {/* Scale bar */}
        <g transform={`translate(${iX}, ${cY + cH + 16})`}>
          <line x1={0} y1={0} x2={scale} y2={0} stroke="#475569" strokeWidth={1.5} />
          <line x1={0} y1={-3} x2={0} y2={3} stroke="#475569" strokeWidth={1.5} />
          <line x1={scale} y1={-3} x2={scale} y2={3} stroke="#475569" strokeWidth={1.5} />
          <text x={scale / 2} y={10} textAnchor="middle" fontSize="8" fill="#475569" fontFamily="monospace">1 m</text>
        </g>

        {/* Floor material label */}
        <text x={iX + iW / 2} y={cY + cH + 26}
          textAnchor="middle" fontSize="9" fill="#475569" fontFamily="monospace">
          Boden: {FLOOR_MATERIALS[effectiveConfig.floor_material]?.label || "–"}
        </text>
      </svg>

      {/* Legend */}
      <div className="flex flex-wrap gap-3 mt-2 pt-2 border-t border-slate-700/30">
        {rooms.map((r, i) => (
          <div key={i} className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-sm" style={{ background: i === 0 ? floorColor : r.fill, opacity: 0.85 }} />
            <span className="text-xs text-slate-500">{r.label}</span>
          </div>
        ))}
        {modules.length > 1 && (
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-sm border border-amber-400/60" style={{ background: "transparent" }} />
            <span className="text-xs text-slate-500">Modulfuge</span>
          </div>
        )}
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-sm bg-amber-400/30" />
          <span className="text-xs text-slate-500">Wand</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-sm bg-sky-400/30" />
          <span className="text-xs text-slate-500">Fenster / Tür</span>
        </div>
      </div>
    </div>
  );
}