import React, { useState, useCallback } from "react";
import SyncedFloorplan from "./SyncedFloorplan";
import ElementPlacementToolbar from "./ElementPlacementToolbar";
import ElementListPanel from "./ElementListPanel";
import { renderElement, renderPlacementPreview } from "./ElementRenderer";

export default function FloorplanWithElements({
  floorplan,
  elements = [],
  onElementsChange,
  totalArea,
  roomCount,
  onRoomSelect,
  selectedRoomId,
  onUpdateRoom,
}) {
  const [selectedElementType, setSelectedElementType] = useState(null);
  const [selectedElementId, setSelectedElementId] = useState(null);
  const [mousePos, setMousePos] = useState(null);

  // SVG Skalierung (muss mit SyncedFloorplan synchron sein)
  const padding = 20;
  const containerWidth = 600;
  const containerHeight = 400;

  const rooms = floorplan?.rooms || [];
  const roomMinX = rooms.length > 0 ? Math.min(...rooms.map((r) => r.x)) : 0;
  const roomMaxX = rooms.length > 0 ? Math.max(...rooms.map((r) => r.x + r.width)) : 1;
  const roomMinY = rooms.length > 0 ? Math.min(...rooms.map((r) => r.y)) : 0;
  const roomMaxY = rooms.length > 0 ? Math.max(...rooms.map((r) => r.y + r.height)) : 1;

  const floorplanWidth = roomMaxX - roomMinX;
  const floorplanHeight = roomMaxY - roomMinY;

  const scaleX = (containerWidth - 2 * padding) / floorplanWidth;
  const scaleY = (containerHeight - 2 * padding) / floorplanHeight;
  const scale = Math.min(scaleX, scaleY);

  const toWorldX = (svgX) => (svgX - padding) / scale + roomMinX;
  const toWorldY = (svgY) => (svgY - padding) / scale + roomMinY;
  const toSvgX = (x) => (x - roomMinX) * scale + padding;
  const toSvgY = (y) => (y - roomMinY) * scale + padding;

  // Element platzieren
  const handleSvgClick = useCallback(
    (e) => {
      if (!selectedElementType) return;

      const svg = e.currentTarget;
      const rect = svg.getBoundingClientRect();
      const svgX = e.clientX - rect.left;
      const svgY = e.clientY - rect.top;

      // Prüfen ob Click im Grundriss-Bereich
      if (
        svgX < padding ||
        svgX > containerWidth - padding ||
        svgY < padding ||
        svgY > containerHeight - padding
      ) {
        return;
      }

      const worldX = toWorldX(svgX);
      const worldY = toWorldY(svgY);

      const newElement = {
        id: Math.random().toString(36).substr(2, 9),
        type: selectedElementType,
        x: worldX,
        y: worldY,
      };

      onElementsChange([...elements, newElement]);
      setSelectedElementType(null);
    },
    [selectedElementType, elements, onElementsChange, padding, containerWidth, containerHeight, toWorldX, toWorldY]
  );

  const handleMouseMove = useCallback(
    (e) => {
      if (!selectedElementType) {
        setMousePos(null);
        return;
      }

      const svg = e.currentTarget;
      const rect = svg.getBoundingClientRect();
      const svgX = e.clientX - rect.left;
      const svgY = e.clientY - rect.top;

      // Nur anzeigen wenn im Bereich
      if (
        svgX >= padding &&
        svgX <= containerWidth - padding &&
        svgY >= padding &&
        svgY <= containerHeight - padding
      ) {
        setMousePos({ x: svgX, y: svgY });
      } else {
        setMousePos(null);
      }
    },
    [selectedElementType, padding, containerWidth, containerHeight]
  );

  const handleDeleteElement = useCallback(
    (id) => {
      onElementsChange(elements.filter((el) => el.id !== id));
      if (selectedElementId === id) {
        setSelectedElementId(null);
      }
    },
    [elements, onElementsChange, selectedElementId]
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
      {/* Linke Seite: Floorplan + SVG */}
      <div className="lg:col-span-8 space-y-3">
        {/* Toolbar */}
        <ElementPlacementToolbar
          onSelect={setSelectedElementType}
          selectedType={selectedElementType}
          onDeselect={() => setSelectedElementType(null)}
        />

        {/* Floorplan mit SVG-Overlay für Elemente */}
        <div className="relative bg-slate-900/50 border border-slate-700/50 rounded-xl p-4 overflow-auto">
          <svg
            width={containerWidth}
            height={containerHeight}
            className="mx-auto bg-slate-950 rounded-lg border border-slate-700/30"
            style={{ userSelect: "none", cursor: selectedElementType ? "crosshair" : "default" }}
            onClick={handleSvgClick}
            onMouseMove={handleMouseMove}
            onMouseLeave={() => setMousePos(null)}
          >
            {/* Render SyncedFloorplan Content */}
            {rooms.map((room) => {
              const isSelected = selectedRoomId === room.id;
              const x = toSvgX(room.x);
              const y = toSvgY(room.y);
              const w = (room.width || 1) * scale;
              const h = (room.height || 1) * scale;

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

              return (
                <g
                  key={room.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    onRoomSelect?.(room.id);
                  }}
                  style={{ cursor: "pointer" }}
                >
                  <rect
                    x={x}
                    y={y}
                    width={w}
                    height={h}
                    fill={colors[room.type] || "#e5e7eb"}
                    stroke={isSelected ? "#fbbf24" : "#475569"}
                    strokeWidth={isSelected ? "3" : "2"}
                    opacity={isSelected ? 1 : 0.7}
                  />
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
                </g>
              );
            })}

            {/* Platzierte Elemente */}
            {elements.map((el) =>
              renderElement(
                el,
                scale,
                padding,
                padding,
                selectedElementId === el.id,
                setSelectedElementId,
                handleDeleteElement,
                roomMinX,
                roomMinY
              )
            )}

            {/* Placement Preview */}
            {mousePos && selectedElementType && renderPlacementPreview(mousePos.x, mousePos.y, selectedElementType)}
          </svg>
        </div>
      </div>

      {/* Rechte Seite: Element Liste */}
      <div className="lg:col-span-4">
        <ElementListPanel
          elements={elements}
          onSelect={setSelectedElementId}
          onDelete={handleDeleteElement}
          selectedId={selectedElementId}
        />
      </div>
    </div>
  );
}