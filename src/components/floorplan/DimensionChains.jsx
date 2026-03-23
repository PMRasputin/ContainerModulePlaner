import React from "react";
import { getWindowType, getDoorType } from "@/components/configurator/windowDoorTypes";

const DIM_COLOR      = "#64748b";
const DIM_TEXT_COLOR = "#94a3b8";
const WIN_DIM_COLOR  = "#38bdf8";
const DOOR_DIM_COLOR = "#f59e0b";
const TICK_H         = 4;
const ARROW_SIZE     = 5;

// Arrow marker defs – included once inside <defs>
export function DimArrowDefs() {
  return (
    <>
      <marker id="dim-arrow-e" markerWidth={ARROW_SIZE} markerHeight={ARROW_SIZE} refX={ARROW_SIZE - 0.5} refY={ARROW_SIZE / 2} orient="auto">
        <path d={`M0,0 L0,${ARROW_SIZE} L${ARROW_SIZE},${ARROW_SIZE / 2} z`} fill={DIM_COLOR} />
      </marker>
      <marker id="dim-arrow-s" markerWidth={ARROW_SIZE} markerHeight={ARROW_SIZE} refX={0.5} refY={ARROW_SIZE / 2} orient="auto">
        <path d={`M${ARROW_SIZE},0 L${ARROW_SIZE},${ARROW_SIZE} L0,${ARROW_SIZE / 2} z`} fill={DIM_COLOR} />
      </marker>
      <marker id="dim-arrow-win-e" markerWidth={ARROW_SIZE} markerHeight={ARROW_SIZE} refX={ARROW_SIZE - 0.5} refY={ARROW_SIZE / 2} orient="auto">
        <path d={`M0,0 L0,${ARROW_SIZE} L${ARROW_SIZE},${ARROW_SIZE / 2} z`} fill={WIN_DIM_COLOR} />
      </marker>
      <marker id="dim-arrow-win-s" markerWidth={ARROW_SIZE} markerHeight={ARROW_SIZE} refX={0.5} refY={ARROW_SIZE / 2} orient="auto">
        <path d={`M${ARROW_SIZE},0 L${ARROW_SIZE},${ARROW_SIZE} L0,${ARROW_SIZE / 2} z`} fill={WIN_DIM_COLOR} />
      </marker>
      <marker id="dim-arrow-door-e" markerWidth={ARROW_SIZE} markerHeight={ARROW_SIZE} refX={ARROW_SIZE - 0.5} refY={ARROW_SIZE / 2} orient="auto">
        <path d={`M0,0 L0,${ARROW_SIZE} L${ARROW_SIZE},${ARROW_SIZE / 2} z`} fill={DOOR_DIM_COLOR} />
      </marker>
      <marker id="dim-arrow-door-s" markerWidth={ARROW_SIZE} markerHeight={ARROW_SIZE} refX={0.5} refY={ARROW_SIZE / 2} orient="auto">
        <path d={`M${ARROW_SIZE},0 L${ARROW_SIZE},${ARROW_SIZE} L0,${ARROW_SIZE / 2} z`} fill={DOOR_DIM_COLOR} />
      </marker>
    </>
  );
}

// Horizontal dimension line
function HDim({ x1, x2, y, label, color = DIM_COLOR, textColor = DIM_TEXT_COLOR, fontSize = 7.5 }) {
  if (Math.abs(x2 - x1) < 4) return null;
  const mx = (x1 + x2) / 2;
  const markerE = color === WIN_DIM_COLOR ? "url(#dim-arrow-win-e)" : color === DOOR_DIM_COLOR ? "url(#dim-arrow-door-e)" : "url(#dim-arrow-e)";
  const markerS = color === WIN_DIM_COLOR ? "url(#dim-arrow-win-s)" : color === DOOR_DIM_COLOR ? "url(#dim-arrow-door-s)" : "url(#dim-arrow-s)";
  return (
    <g>
      <line x1={x1} y1={y - TICK_H} x2={x1} y2={y + TICK_H} stroke={color} strokeWidth={0.7} />
      <line x1={x2} y1={y - TICK_H} x2={x2} y2={y + TICK_H} stroke={color} strokeWidth={0.7} />
      <line x1={x1 + 1} y1={y} x2={x2 - 1} y2={y} stroke={color} strokeWidth={0.7}
        markerEnd={markerE} markerStart={markerS} />
      <rect x={mx - 14} y={y - 7} width={28} height={9} fill="#0a0f1a" rx={1} opacity={0.85} />
      <text x={mx} y={y} textAnchor="middle" dominantBaseline="middle"
        fontSize={fontSize} fill={textColor} fontFamily="monospace" fontWeight="500">
        {label}
      </text>
    </g>
  );
}

// Vertical dimension line
function VDim({ x, y1, y2, label, color = DIM_COLOR, textColor = DIM_TEXT_COLOR, fontSize = 7.5 }) {
  if (Math.abs(y2 - y1) < 4) return null;
  const my = (y1 + y2) / 2;
  const markerE = color === WIN_DIM_COLOR ? "url(#dim-arrow-win-e)" : color === DOOR_DIM_COLOR ? "url(#dim-arrow-door-e)" : "url(#dim-arrow-e)";
  const markerS = color === WIN_DIM_COLOR ? "url(#dim-arrow-win-s)" : color === DOOR_DIM_COLOR ? "url(#dim-arrow-door-s)" : "url(#dim-arrow-s)";
  return (
    <g>
      <line x1={x - TICK_H} y1={y1} x2={x + TICK_H} y2={y1} stroke={color} strokeWidth={0.7} />
      <line x1={x - TICK_H} y1={y2} x2={x + TICK_H} y2={y2} stroke={color} strokeWidth={0.7} />
      <line x1={x} y1={y1 + 1} x2={x} y2={y2 - 1} stroke={color} strokeWidth={0.7}
        markerEnd={markerE} markerStart={markerS} />
      <rect x={x - 14} y={my - 5} width={28} height={9} fill="#0a0f1a" rx={1} opacity={0.85}
        transform={`rotate(-90, ${x}, ${my})`} />
      <text x={x} y={my} textAnchor="middle" dominantBaseline="middle"
        fontSize={fontSize} fill={textColor} fontFamily="monospace" fontWeight="500"
        transform={`rotate(-90, ${x}, ${my})`}>
        {label}
      </text>
    </g>
  );
}

function fmtM(m) {
  if (m < 1) return `${Math.round(m * 100)} cm`;
  return `${m.toFixed(2)} m`;
}

function fmtMm(mm) {
  if (mm >= 1000) return `${(mm / 1000).toFixed(2)} m`;
  return `${mm} mm`;
}

export default function DimensionChains({
  ox, oy, drawL, drawW, wallT, scale,
  realL, realW, elements,
  innerWallCount, allXPositions,
}) {
  // Outer dimension line offsets
  const outerBottom = oy + drawW + 20;
  const outerLeft   = ox - 20;

  // Sort elements per wall for chain dimensions
  const byWall = { top: [], bottom: [], left: [], right: [] };
  elements.forEach((el) => {
    if (byWall[el.wall]) byWall[el.wall].push(el);
  });
  Object.keys(byWall).forEach((w) => byWall[w].sort((a, b) => a.pos - b.pos));

  // Build horizontal chain for top/bottom walls
  function buildHChain(wallId, wallY, chainY, flipSign) {
    const wallElements = byWall[wallId];
    if (!wallElements.length) return null;

    const segments = [];
    let prev = 0; // position in metres from wall start

    wallElements.forEach((el) => {
      const def = el.kind === "window" ? getWindowType(el.type) : getDoorType(el.type);
      const hw = (el.width_mm ?? def.width_mm) / 2000; // half-width in m
      const left = el.pos - hw;
      const right = el.pos + hw;

      // gap before element
      if (left - prev > 0.01) {
        segments.push({ type: "gap", start: prev, end: left });
      }
      segments.push({ type: el.kind, start: left, end: right, el });
      prev = right;
    });
    // trailing gap
    if (realL - prev > 0.01) segments.push({ type: "gap", start: prev, end: realL });

    const lineY = chainY;
    return segments.map((seg, i) => {
      const x1 = ox + seg.start * scale;
      const x2 = ox + seg.end * scale;
      const color = seg.type === "window" ? WIN_DIM_COLOR : seg.type === "door" ? DOOR_DIM_COLOR : DIM_COLOR;
      const textColor = seg.type === "window" ? WIN_DIM_COLOR : seg.type === "door" ? DOOR_DIM_COLOR : DIM_TEXT_COLOR;
      const distM = seg.end - seg.start;
      return (
        <HDim key={i} x1={x1} x2={x2} y={lineY}
          label={fmtM(distM)} color={color} textColor={textColor} />
      );
    });
  }

  // Build vertical chain for left/right walls
  function buildVChain(wallId, wallX, chainX) {
    const wallElements = byWall[wallId];
    if (!wallElements.length) return null;

    const segments = [];
    let prev = 0;

    wallElements.forEach((el) => {
      const def = el.kind === "window" ? getWindowType(el.type) : getDoorType(el.type);
      const hw = (el.width_mm ?? def.width_mm) / 2000;
      const top = el.pos - hw;
      const bot = el.pos + hw;
      if (top - prev > 0.01) segments.push({ type: "gap", start: prev, end: top });
      segments.push({ type: el.kind, start: top, end: bot, el });
      prev = bot;
    });
    if (realW - prev > 0.01) segments.push({ type: "gap", start: prev, end: realW });

    return segments.map((seg, i) => {
      const y1 = oy + seg.start * scale;
      const y2 = oy + seg.end * scale;
      const color = seg.type === "window" ? WIN_DIM_COLOR : seg.type === "door" ? DOOR_DIM_COLOR : DIM_COLOR;
      const textColor = seg.type === "window" ? WIN_DIM_COLOR : seg.type === "door" ? DOOR_DIM_COLOR : DIM_TEXT_COLOR;
      return (
        <VDim key={i} x={chainX} y1={y1} y2={y2}
          label={fmtM(seg.end - seg.start)} color={color} textColor={textColor} />
      );
    });
  }

  const hasTop    = byWall.top.length > 0;
  const hasBottom = byWall.bottom.length > 0;
  const hasLeft   = byWall.left.length > 0;
  const hasRight  = byWall.right.length > 0;

  const topChainY    = oy - 18;
  const bottomChainY = oy + drawW + 20;
  const leftChainX   = ox - 20;
  const rightChainX  = ox + drawL + 20;

  // Outer overall dimensions
  const outerDimY = hasBottom ? bottomChainY + 16 : bottomChainY;
  const outerDimX = hasLeft   ? leftChainX - 16   : leftChainX;

  // Partition chain (inner walls) above the container
  const partitionChainY = oy - (hasTop ? 34 : 18);

  return (
    <g pointerEvents="none">
      {/* ── Element chains per wall ─────────────────────────────────────── */}
      {hasTop    && buildHChain("top",    oy,             topChainY)}
      {hasBottom && buildHChain("bottom", oy + drawW,     bottomChainY)}
      {hasLeft   && buildVChain("left",   ox,             leftChainX)}
      {hasRight  && buildVChain("right",  ox + drawL,     rightChainX)}

      {/* ── Inner wall / room partition chain (horizontal, above) ────── */}
      {innerWallCount > 0 && allXPositions.slice(0, -1).map((zx, i) => {
        const nextX = allXPositions[i + 1];
        const roomW = (nextX - zx) / scale;
        return (
          <HDim key={`room-${i}`} x1={zx} x2={nextX} y={partitionChainY}
            label={fmtM(roomW)} />
        );
      })}

      {/* ── Overall outer dimensions ─────────────────────────────────── */}
      {/* Bottom */}
      <HDim x1={ox} x2={ox + drawL} y={outerDimY + 14}
        label={`${realL.toFixed(2)} m`} fontSize={8.5} />
      {/* Vertical extension lines for outer bottom */}
      <line x1={ox} y1={oy + drawW} x2={ox} y2={outerDimY + 18} stroke={DIM_COLOR} strokeWidth={0.5} strokeDasharray="2 2" opacity={0.5} />
      <line x1={ox + drawL} y1={oy + drawW} x2={ox + drawL} y2={outerDimY + 18} stroke={DIM_COLOR} strokeWidth={0.5} strokeDasharray="2 2" opacity={0.5} />

      {/* Left side outer */}
      <VDim x={outerDimX - 14} y1={oy} y2={oy + drawW}
        label={`${realW.toFixed(2)} m`} fontSize={8.5} />
      {/* Horizontal extension lines for outer left */}
      <line x1={ox} y1={oy} x2={outerDimX - 18} y2={oy} stroke={DIM_COLOR} strokeWidth={0.5} strokeDasharray="2 2" opacity={0.5} />
      <line x1={ox} y1={oy + drawW} x2={outerDimX - 18} y2={oy + drawW} stroke={DIM_COLOR} strokeWidth={0.5} strokeDasharray="2 2" opacity={0.5} />
    </g>
  );
}