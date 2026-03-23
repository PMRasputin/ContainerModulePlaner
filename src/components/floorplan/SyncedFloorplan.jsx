import React, { useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Ruler, Square, Edit2, Maximize2 } from "lucide-react";

/**
 * Synchronisierte Floorplan-Komponente
 * Reaktiv, zeigt Grundriss mit allen Raumdaten
 * Aktualisiert sich sofort bei jeder Projektänderung
 */

export default function SyncedFloorplan({
  floorplan,
  totalArea,
  roomCount,
  onRoomSelect,
  selectedRoomId,
  onUpdateRoom,
}) {
  if (!floorplan || !floorplan.rooms) {
    return (
      <div className="bg-slate-900/70 border border-slate-700/50 rounded-xl p-6 text-center text-slate-500">
        Keine Grundrissdaten verfügbar
      </div>
    );
  }

  const rooms = floorplan.rooms || [];

  // Berechne Skalierung für SVG-Rendering
  const padding = 20;
  const containerWidth = 600;
  const containerHeight = 400;

  const roomMinX = Math.min(...rooms.map((r) => r.x));
  const roomMaxX = Math.max(...rooms.map((r) => r.x + r.width));
  const roomMinY = Math.min(...rooms.map((r) => r.y));
  const roomMaxY = Math.max(...rooms.map((r) => r.y + r.height));

  const floorplanWidth = roomMaxX - roomMinX;
  const floorplanHeight = roomMaxY - roomMinY;

  const scaleX = (containerWidth - 2 * padding) / floorplanWidth;
  const scaleY = (containerHeight - 2 * padding) / floorplanHeight;
  const scale = Math.min(scaleX, scaleY);

  // Hilfsfunktionen für Koordinaten
  const toSvgX = (x) => (x - roomMinX) * scale + padding;
  const toSvgY = (y) => (y - roomMinY) * scale + padding;
  const toSvgW = (w) => w * scale;
  const toSvgH = (h) => h * scale;

  // Farbe basierend auf Raumtyp
  const getRoomColor = (roomType) => {
    const colors = {
      entry: "#6b7280",
      office: "#93c5fd",
      meeting: "#fbbf24",
      bathroom: "#a78bfa",
      kitchen: "#86efac",
      break: "#f87171",
      storage: "#cbd5e1",
      workshop: "#fb923c",
    };
    return colors[roomType] || "#e5e7eb";
  };

  // Berechne Raumflächensumme
  const totalUsedArea = useMemo(
    () => rooms.reduce((sum, r) => sum + (r.area || 0), 0),
    [rooms]
  );

  return (
    <div className="space-y-4">
      {/* Stats Header */}
      <div className="grid grid-cols-3 gap-2">
        <div className="bg-slate-800/50 border border-slate-700/30 rounded-lg p-3">
          <div className="text-xs text-slate-500 mb-1">Räume</div>
          <div className="text-xl font-bold text-amber-400">{roomCount}</div>
        </div>
        <div className="bg-slate-800/50 border border-slate-700/30 rounded-lg p-3">
          <div className="text-xs text-slate-500 mb-1">Gesamtfläche</div>
          <div className="text-xl font-bold text-amber-400">{totalArea.toFixed(1)} m²</div>
        </div>
        <div className="bg-slate-800/50 border border-slate-700/30 rounded-lg p-3">
          <div className="text-xs text-slate-500 mb-1">Nutzfläche</div>
          <div className="text-xl font-bold text-amber-400">{totalUsedArea.toFixed(1)} m²</div>
        </div>
      </div>

      {/* SVG Grundriss */}
      <div className="bg-slate-900/50 border border-slate-700/50 rounded-xl p-4 overflow-auto">
        <svg
          width={containerWidth}
          height={containerHeight}
          className="mx-auto bg-slate-950 rounded-lg border border-slate-700/30"
          style={{ userSelect: "none" }}
        >
          {/* Rasterlinien */}
          {Array.from({ length: Math.ceil(floorplanWidth / 3) }).map((_, i) => {
            const x = toSvgX(roomMinX + i * 3);
            return (
              <line
                key={`gridX${i}`}
                x1={x}
                y1={padding}
                x2={x}
                y2={containerHeight - padding}
                stroke="#334155"
                strokeWidth="0.5"
                opacity="0.3"
              />
            );
          })}

          {/* Raumblöcke */}
          {rooms.map((room) => {
            const isSelected = selectedRoomId === room.id;
            const x = toSvgX(room.x);
            const y = toSvgY(room.y);
            const w = toSvgW(room.width);
            const h = toSvgH(room.height);

            return (
              <g
                key={room.id}
                onClick={() => onRoomSelect?.(room.id)}
                style={{ cursor: "pointer" }}
              >
                {/* Raumelement */}
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  fill={getRoomColor(room.type)}
                  stroke={isSelected ? "#fbbf24" : "#475569"}
                  strokeWidth={isSelected ? "3" : "2"}
                  opacity={isSelected ? 1 : 0.7}
                />

                {/* Raumname und Fläche */}
                {w > 50 && h > 30 && (
                  <>
                    <text
                      x={x + w / 2}
                      y={y + h / 2 - 8}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="600"
                      fill="white"
                      pointerEvents="none"
                    >
                      {room.name}
                    </text>
                    <text
                      x={x + w / 2}
                      y={y + h / 2 + 6}
                      textAnchor="middle"
                      fontSize="9"
                      fill="#e5e7eb"
                      pointerEvents="none"
                    >
                      {room.area?.toFixed(1)} m²
                    </text>
                  </>
                )}

                {/* Fenster-Indikatoren */}
                {room.hasWindow && (
                  <circle cx={x + w / 2} cy={y} r="3" fill="#60a5fa" />
                )}

                {/* Türen-Indikatoren */}
                {room.hasDoor && (
                  <rect
                    x={x + w / 2 - 3}
                    y={y - 5}
                    width="6"
                    height="4"
                    fill="#f87171"
                  />
                )}
              </g>
            );
          })}

          {/* Maßstab */}
          <g opacity="0.5">
            <line
              x1={padding}
              y1={containerHeight - 15}
              x2={padding + 100 / scale}
              y2={containerHeight - 15}
              stroke="#94a3b8"
              strokeWidth="1"
            />
            <text
              x={padding + 50 / scale}
              y={containerHeight - 5}
              textAnchor="middle"
              fontSize="8"
              fill="#94a3b8"
            >
              10m
            </text>
          </g>
        </svg>
      </div>

      {/* Raumliste mit Detailinformationen */}
      <div className="bg-slate-900/50 border border-slate-700/50 rounded-xl p-3 space-y-2 max-h-[300px] overflow-y-auto">
        {rooms.map((room) => (
          <div
            key={room.id}
            onClick={() => onRoomSelect?.(room.id)}
            className={`p-2.5 rounded-lg border cursor-pointer transition-all ${
              selectedRoomId === room.id
                ? "bg-amber-400/20 border-amber-500/50"
                : "bg-slate-800/30 border-slate-700/30 hover:border-slate-600/50"
            }`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-2">
                <div
                  className="w-3 h-3 rounded"
                  style={{ backgroundColor: getRoomColor(room.type) }}
                />
                <span className="font-semibold text-sm text-slate-200">
                  {room.name}
                </span>
              </div>
              <Badge variant="outline" className="text-xs bg-slate-800/50">
                {room.type}
              </Badge>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs text-slate-400">
              <div className="flex items-center gap-1">
                <Square className="w-3 h-3" />
                {room.area?.toFixed(1)} m²
              </div>
              <div>
                {room.width?.toFixed(2)} × {room.height?.toFixed(2)} m
              </div>
              <div className="flex gap-1">
                {room.hasWindow && (
                  <span className="bg-blue-500/20 text-blue-300 px-1.5 rounded text-xs">
                    ⊞ Fenster
                  </span>
                )}
                {room.hasDoor && (
                  <span className="bg-red-500/20 text-red-300 px-1.5 rounded text-xs">
                    ⊟ Tür
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}