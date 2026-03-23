import React from "react";
import { ELEMENT_TYPES } from "./ElementPlacementToolbar";

/**
 * Rendert ein einzelnes Elektro-/Sanitär-Element im SVG
 */
export function renderElement(element, scale, offsetX, offsetY, isSelected, onSelect, onDelete, roomMinX, roomMinY) {
  const type = ELEMENT_TYPES[element.type];
  if (!type) return null;

  const x = offsetX + (element.x - (roomMinX || 0)) * scale;
  const y = offsetY + (element.y - (roomMinY || 0)) * scale;
  const size = type.size / 2;

  const handleClick = (e) => {
    e.stopPropagation();
    onSelect(element.id);
  };

  const handleDelete = (e) => {
    e.stopPropagation();
    e.preventDefault();
    onDelete(element.id);
  };

  return (
    <g key={element.id} onClick={handleClick} style={{ cursor: "pointer" }}>
      {/* Background circle */}
      <circle
        cx={x}
        cy={y}
        r={size + 3}
        fill={type.color}
        opacity={isSelected ? 0.3 : 0.15}
        stroke={type.color}
        strokeWidth={isSelected ? 2 : 1}
        strokeDasharray={isSelected ? "2,2" : "none"}
      />

      {/* Icon */}
      <text
        x={x}
        y={y}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={size * 1.5}
        fill={type.color}
        fontWeight="bold"
        pointerEvents="none"
      >
        {type.icon}
      </text>

      {/* Label on hover */}
      {isSelected && (
        <>
          <rect
            x={x - 35}
            y={y - 25}
            width="70"
            height="20"
            rx="3"
            fill={type.color}
            opacity="0.9"
          />
          <text
            x={x}
            y={y - 15}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize="10"
            fill="white"
            fontWeight="bold"
            pointerEvents="none"
          >
            {type.label}
          </text>
          {/* Delete button */}
          <circle
            cx={x + 30}
            cy={y - 25}
            r="7"
            fill="#ef4444"
            opacity="0.8"
            style={{ cursor: "pointer" }}
            onClick={handleDelete}
          />
          <text
            x={x + 30}
            y={y - 25}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize="12"
            fill="white"
            fontWeight="bold"
            pointerEvents="none"
          >
            ×
          </text>
        </>
      )}
    </g>
  );
}

/**
 * Platzierungs-Vorschau beim Mauszeiger
 */
export function renderPlacementPreview(x, y, elementType) {
  const type = ELEMENT_TYPES[elementType];
  if (!type) return null;

  const size = type.size / 2;

  return (
    <g opacity="0.5">
      <circle cx={x} cy={y} r={size + 3} fill={type.color} />
      <text
        x={x}
        y={y}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={size * 1.5}
        fill={type.color}
        fontWeight="bold"
      >
        {type.icon}
      </text>
    </g>
  );
}