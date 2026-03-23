import React from "react";
import { getWindowType, getDoorType } from "@/components/configurator/windowDoorTypes";
import { MIN_EDGE_GAP } from "./usePlacement";

/**
 * Renders dimension guides during drag or placement preview.
 * Shows: left gap / element width / right gap
 * Plus a validity indicator badge.
 */
export default function SnapGuides({ dragging, hoverWall, hoverPos, hoverValid, hoverError,
  ox, oy, drawL, drawW, wallT, scale, realL, realW, mode }) {

  // ── Drag guide (while moving an existing element) ─────────────────────────
  if (dragging) {
    const { el, posM } = dragging;
    if (!el) return null;
    return <DimGuide el={el} posM={posM} ox={ox} oy={oy} drawL={drawL} drawW={drawW}
      wallT={wallT} scale={scale} realL={realL} realW={realW} valid={true} />;
  }

  // ── Placement hover guide ─────────────────────────────────────────────────
  if (mode && hoverWall && hoverPos != null) {
    const fakeEl = { kind: mode.kind, type: mode.type, wall: hoverWall };
    return <DimGuide el={fakeEl} posM={hoverPos} ox={ox} oy={oy} drawL={drawL} drawW={drawW}
      wallT={wallT} scale={scale} realL={realL} realW={realW}
      valid={hoverValid} error={hoverError} />;
  }

  return null;
}

function DimGuide({ el, posM, ox, oy, drawL, drawW, wallT, scale, realL, realW, valid, error }) {
  const def = el.kind === "window" ? getWindowType(el.type) : getDoorType(el.type);
  const widthM = def.width_mm / 1000;
  const half = widthM / 2;
  const wallLen = (el.wall === "top" || el.wall === "bottom") ? realL : realW;
  const leftGap  = Math.max(0, posM - half);
  const rightGap = Math.max(0, wallLen - posM - half);
  const accentColor = valid ? "#fbbf24" : "#f87171";
  const dimColor = valid ? "#94a3b8" : "#f87171";

  if (el.wall === "top" || el.wall === "bottom") {
    const cx = ox + posM * scale;
    const wallY = el.wall === "top" ? oy : oy + drawW;
    const lineY = el.wall === "top" ? wallY - 18 : wallY + 18;
    const labelY = el.wall === "top" ? lineY - 5 : lineY + 10;

    return (
      <g pointerEvents="none">
        {/* Left gap */}
        <line x1={ox} y1={lineY} x2={ox + (posM - half) * scale} y2={lineY} stroke={dimColor} strokeWidth={0.8} strokeDasharray="3 2" />
        <text x={(ox + ox + (posM - half) * scale) / 2} y={labelY} textAnchor="middle" fontSize="8" fill={dimColor} fontFamily="monospace">
          {leftGap.toFixed(2)}m
        </text>
        {/* Element width */}
        <line x1={ox + (posM - half) * scale} y1={lineY} x2={ox + (posM + half) * scale} y2={lineY} stroke={accentColor} strokeWidth={1.5} />
        <line x1={ox + (posM - half) * scale} y1={lineY - 4} x2={ox + (posM - half) * scale} y2={lineY + 4} stroke={accentColor} strokeWidth={1} />
        <line x1={ox + (posM + half) * scale} y1={lineY - 4} x2={ox + (posM + half) * scale} y2={lineY + 4} stroke={accentColor} strokeWidth={1} />
        <text x={cx} y={labelY} textAnchor="middle" fontSize="9" fill={accentColor} fontFamily="monospace" fontWeight="bold">
          {def.width_mm}mm
        </text>
        {/* Right gap */}
        <line x1={ox + (posM + half) * scale} y1={lineY} x2={ox + drawL} y2={lineY} stroke={dimColor} strokeWidth={0.8} strokeDasharray="3 2" />
        <text x={(ox + (posM + half) * scale + ox + drawL) / 2} y={labelY} textAnchor="middle" fontSize="8" fill={dimColor} fontFamily="monospace">
          {rightGap.toFixed(2)}m
        </text>
        {/* Center snap line */}
        <line x1={cx} y1={oy} x2={cx} y2={oy + drawW} stroke="#334155" strokeWidth={0.5} strokeDasharray="2 4" opacity={0.5} />
        {/* Error badge */}
        {error && (
          <g>
            <rect x={cx - 60} y={wallY + (el.wall === "top" ? -36 : 6)} width={120} height={16} rx={4} fill="#7f1d1d" fillOpacity={0.9} />
            <text x={cx} y={wallY + (el.wall === "top" ? -24 : 18)} textAnchor="middle" fontSize="8" fill="#fca5a5" fontFamily="sans-serif">{error}</text>
          </g>
        )}
      </g>
    );
  } else {
    const cy = oy + posM * scale;
    const wallX = el.wall === "left" ? ox : ox + drawL;
    const lineX = el.wall === "left" ? wallX - 18 : wallX + 18;
    const labelX = el.wall === "left" ? lineX - 5 : lineX + 5;

    return (
      <g pointerEvents="none">
        {/* Top gap */}
        <line x1={lineX} y1={oy} x2={lineX} y2={oy + (posM - half) * scale} stroke={dimColor} strokeWidth={0.8} strokeDasharray="3 2" />
        <text x={labelX} y={(oy + oy + (posM - half) * scale) / 2} textAnchor={el.wall === "left" ? "end" : "start"} fontSize="8" fill={dimColor} fontFamily="monospace">
          {leftGap.toFixed(2)}m
        </text>
        {/* Element height bar */}
        <line x1={lineX} y1={oy + (posM - half) * scale} x2={lineX} y2={oy + (posM + half) * scale} stroke={accentColor} strokeWidth={1.5} />
        <text x={labelX} y={cy + 3} textAnchor={el.wall === "left" ? "end" : "start"} fontSize="9" fill={accentColor} fontFamily="monospace" fontWeight="bold">
          {def.width_mm}mm
        </text>
        {/* Bottom gap */}
        <line x1={lineX} y1={oy + (posM + half) * scale} x2={lineX} y2={oy + drawW} stroke={dimColor} strokeWidth={0.8} strokeDasharray="3 2" />
        <text x={labelX} y={(oy + (posM + half) * scale + oy + drawW) / 2} textAnchor={el.wall === "left" ? "end" : "start"} fontSize="8" fill={dimColor} fontFamily="monospace">
          {rightGap.toFixed(2)}m
        </text>
        {/* Horizontal snap line */}
        <line x1={ox} y1={cy} x2={ox + drawL} y2={cy} stroke="#334155" strokeWidth={0.5} strokeDasharray="2 4" opacity={0.5} />
      </g>
    );
  }
}