import React, { useMemo } from 'react';
import { generateFloorplanSVG } from '@/utils/floorplanRenderer';

export default function Floorplan2DRenderer({ floorplan, scale = 50 }) {
  const svgData = useMemo(() => {
    return generateFloorplanSVG(floorplan, 600, 250, scale);
  }, [floorplan, scale]);

  if (!svgData) {
    return (
      <div className="w-full h-64 bg-slate-800/30 rounded-lg border border-slate-700/50 flex items-center justify-center">
        <p className="text-slate-500 text-sm">Kein Grundriss verfügbar</p>
      </div>
    );
  }

  const { width, height, elements } = svgData;

  return (
    <div className="w-full flex justify-center">
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className="border border-slate-700/50 rounded-lg bg-slate-900/50"
      >
        {/* Grid */}
        <defs>
          <pattern
            id="grid"
            width={scale}
            height={scale}
            patternUnits="userSpaceOnUse"
          >
            <path
              d={`M ${scale} 0 L 0 0 0 ${scale}`}
              fill="none"
              stroke="#334155"
              strokeWidth="0.5"
              opacity="0.3"
            />
          </pattern>
        </defs>
        <rect width={width} height={height} fill="url(#grid)" />

        {/* Render elements */}
        {elements.map((el, idx) => {
          if (el.type === 'rect') {
            return (
              <rect
                key={idx}
                x={el.x}
                y={el.y}
                width={el.width}
                height={el.height}
                fill={el.fill}
                stroke={el.stroke}
                strokeWidth={el.strokeWidth}
                opacity={el.opacity}
              />
            );
          } else if (el.type === 'line') {
            return (
              <line
                key={idx}
                x1={el.x1}
                y1={el.y1}
                x2={el.x2}
                y2={el.y2}
                stroke={el.stroke}
                strokeWidth={el.strokeWidth}
              />
            );
          } else if (el.type === 'text') {
            return (
              <text
                key={idx}
                x={el.x}
                y={el.y}
                fontSize={el.fontSize}
                fill={el.fill}
                textAnchor={el.textAnchor}
                dominantBaseline={el.dominantBaseline}
              >
                {el.text}
              </text>
            );
          }
          return null;
        })}
      </svg>
    </div>
  );
}