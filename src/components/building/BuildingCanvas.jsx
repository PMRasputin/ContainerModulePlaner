import React, { useRef, useState, useCallback } from "react";
import { MODULE_TYPES } from "./moduleDefinitions";
import { Trash2, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";

const SCALE = 60; // px per meter
const GRID_DISPLAY = 3; // 3m grid

export default function BuildingCanvas({
  modules,
  selectedId,
  onSelect,
  onMove,
  onDelete,
  validation,
}) {
  const canvasRef = useRef(null);
  const [dragging, setDragging] = useState(null);
  const [hoverLevel, setHoverLevel] = useState(0);

  if (modules.length === 0) {
    return (
      <div className="w-full h-80 bg-slate-900/40 border border-dashed border-slate-600 rounded-lg flex items-center justify-center text-slate-500">
        Noch keine Module. Füge das erste Modul hinzu →
      </div>
    );
  }

  // Berechne Viewport-Grenzen
  const allX = modules.flatMap((m) => [
    m.position_x,
    m.position_x + MODULE_TYPES[m.module_type].length,
  ]);
  const allY = modules.flatMap((m) => [
    m.position_y,
    m.position_y + MODULE_TYPES[m.module_type].width,
  ]);

  const minX = Math.min(...allX);
  const maxX = Math.max(...allX);
  const minY = Math.min(...allY);
  const maxY = Math.max(...allY);

  const padding = 2;
  const width = (maxX - minX + padding * 2) * SCALE;
  const height = (maxY - minY + padding * 2) * SCALE;

  const toSvgX = (x) => (x - minX + padding) * SCALE;
  const toSvgY = (y) => (y - minY + padding) * SCALE;

  const handleMouseMove = (e) => {
    if (!dragging || !canvasRef.current) return;

    const svg = canvasRef.current;
    const rect = svg.getBoundingClientRect();
    const svgX = ((e.clientX - rect.left) / rect.width) * width;
    const svgY = ((e.clientY - rect.top) / rect.height) * height;

    const worldX = svgX / SCALE + minX - padding;
    const worldY = svgY / SCALE + minY - padding;

    // Snap to 3m grid
    const gridX = Math.round(worldX / 3) * 3;
    const gridY = Math.round(worldY / 3) * 3;

    onMove(dragging.moduleId, gridX, gridY, dragging.level);
  };

  const handleMouseUp = () => {
    setDragging(null);
  };

  const filteredModules = modules.filter((m) => m.level === hoverLevel);
  const maxLevels = Math.max(...modules.map((m) => m.level), 0) + 1;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <span className="text-xs text-slate-400">Geschoss:</span>
        <div className="flex gap-1">
          {Array.from({ length: maxLevels }).map((_, level) => (
            <button
              key={level}
              onClick={() => setHoverLevel(level)}
              className={`px-3 py-1 rounded text-xs font-medium transition-all ${
                hoverLevel === level
                  ? "bg-amber-400/20 text-amber-400 border border-amber-500/50"
                  : "bg-slate-800 text-slate-400 border border-slate-700 hover:border-slate-600"
              }`}
            >
              {level === 0 ? "EG" : `${level}. OG`}
            </button>
          ))}
        </div>
      </div>

      <svg
        ref={canvasRef}
        width={width}
        height={height}
        className="w-full border border-slate-700 rounded-lg bg-slate-900/60"
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        style={{ cursor: dragging ? "grabbing" : "grab" }}
      >
        {/* Grid */}
        <defs>
          <pattern
            id="grid"
            width={GRID_DISPLAY * SCALE}
            height={GRID_DISPLAY * SCALE}
            patternUnits="userSpaceOnUse"
          >
            <path
              d={`M ${GRID_DISPLAY * SCALE} 0 L 0 0 0 ${GRID_DISPLAY * SCALE}`}
              fill="none"
              stroke="#334155"
              strokeWidth="0.5"
            />
          </pattern>
        </defs>
        <rect width={width} height={height} fill="url(#grid)" />

        {/* Module */}
        {filteredModules.map((module) => {
          const dims = MODULE_TYPES[module.module_type];
          const x = toSvgX(module.position_x);
          const y = toSvgY(module.position_y);
          const w = dims.length * SCALE;
          const h = dims.width * SCALE;

          const isSelected = selectedId === module.id;
          const isValid = validation.status === "valid";
          const color = isValid ? "#f59e0b" : validation.status === "warning" ? "#eab308" : "#ef4444";
          const bgColor = isValid ? "#f59e0b20" : validation.status === "warning" ? "#eab30820" : "#ef444420";

          return (
            <g
              key={module.id}
              style={{ cursor: "grab" }}
              onMouseDown={() => {
                setDragging({ moduleId: module.id, level: module.level });
                onSelect(module.id);
              }}
            >
              <rect
                x={x}
                y={y}
                width={w}
                height={h}
                fill={bgColor}
                stroke={color}
                strokeWidth={isSelected ? 3 : 2}
                rx={2}
              />
              <text
                x={x + w / 2}
                y={y + h / 2}
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize="12"
                fill={color}
                fontWeight="bold"
                pointerEvents="none"
              >
                {module.module_type}
              </text>
            </g>
          );
        })}

        {/* Dimensionen */}
        <text x={10} y={20} fontSize="11" fill="#94a3b8" fontFamily="monospace">
          {(maxX - minX).toFixed(1)}m × {(maxY - minY).toFixed(1)}m
        </text>
      </svg>
    </div>
  );
}