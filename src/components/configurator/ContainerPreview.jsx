import React from "react";

const SIZES = {
  "10ft":  { width: 240, height: 150 },
  "20ft":  { width: 360, height: 150 },
  "40ft":  { width: 500, height: 150 },
  "sonder":{ width: 320, height: 150 },
};

const INSULATION_COLOR = {
  keine: null,
  standard_mineralwolle: "#fbbf24",
  premium_pu_schaum: "#a78bfa",
  oeko_hanf: "#4ade80",
};

const FLOOR_COLOR = {
  standard_sperrholz: "#78716c",
  vinyl: "#6366f1",
  epoxidharz: "#14b8a6",
  fliesen: "#e879f9",
};

const USAGE_LABEL = {
  buero: "Büro", lager: "Lager", wohnen: "Wohnen", sanitaer: "Sanitär", technik: "Technik",
};

export default function ContainerPreview({ config }) {
  const size = SIZES[config.container_size] || SIZES["20ft"];
  const svgWidth = 580;
  const svgHeight = 290;
  const offsetX = (svgWidth - size.width) / 2;
  const offsetY = (svgHeight - size.height) / 2 + 10;

  const doorWidth = 26, doorHeight = 52;
  const windowWidth = 30, windowHeight = 22;

  const doors = [];
  const doorSpacing = size.width / (config.doors_count + 1);
  for (let i = 0; i < Math.min(config.doors_count, 6); i++) {
    doors.push(
      <g key={`door-${i}`}>
        <rect x={offsetX + doorSpacing * (i + 1) - doorWidth / 2} y={offsetY + size.height - doorHeight - 3} width={doorWidth} height={doorHeight} rx={2} fill="#1e293b" stroke="#f59e0b" strokeWidth={1.5} />
        <circle cx={offsetX + doorSpacing * (i + 1) + doorWidth / 2 - 5} cy={offsetY + size.height - doorHeight / 2 - 3} r={2} fill="#f59e0b" />
      </g>
    );
  }

  const windows = [];
  const windowSpacing = size.width / (config.windows_count + 1);
  for (let i = 0; i < Math.min(config.windows_count, 10); i++) {
    windows.push(
      <g key={`window-${i}`}>
        <rect x={offsetX + windowSpacing * (i + 1) - windowWidth / 2} y={offsetY + 24} width={windowWidth} height={windowHeight} rx={2} fill="#7dd3fc" fillOpacity={0.25} stroke="#38bdf8" strokeWidth={1.5} />
        <line x1={offsetX + windowSpacing * (i + 1)} y1={offsetY + 24} x2={offsetX + windowSpacing * (i + 1)} y2={offsetY + 24 + windowHeight} stroke="#38bdf8" strokeWidth={0.8} />
        <line x1={offsetX + windowSpacing * (i + 1) - windowWidth / 2} y1={offsetY + 24 + windowHeight / 2} x2={offsetX + windowSpacing * (i + 1) + windowWidth / 2} y2={offsetY + 24 + windowHeight / 2} stroke="#38bdf8" strokeWidth={0.8} />
      </g>
    );
  }

  const innerWalls = [];
  if (config.inner_walls_count > 0) {
    const wallSpacing = size.width / (config.inner_walls_count + 1);
    for (let i = 0; i < Math.min(config.inner_walls_count, 6); i++) {
      innerWalls.push(
        <line key={`wall-${i}`} x1={offsetX + wallSpacing * (i + 1)} y1={offsetY + 4} x2={offsetX + wallSpacing * (i + 1)} y2={offsetY + size.height - 4} stroke="#f59e0b" strokeWidth={1.5} strokeDasharray="5 3" opacity={0.6} />
      );
    }
  }

  const hasSatteldach = config.roof_type === "satteldach";
  const hasPultdach = config.roof_type === "pultdach";
  const hasBegruenung = config.roof_type === "begruenung";
  const roofPoints = hasSatteldach
    ? `${offsetX},${offsetY} ${offsetX + size.width / 2},${offsetY - 28} ${offsetX + size.width},${offsetY}`
    : hasPultdach
    ? `${offsetX},${offsetY - 18} ${offsetX + size.width},${offsetY}`
    : null;

  const insulationColor = INSULATION_COLOR[config.insulation];
  const floorColor = FLOOR_COLOR[config.floor_material] || "#78716c";

  const sizeLabel = config.container_size === "sonder" && config.custom_length && config.custom_width
    ? `${config.custom_length}m × ${config.custom_width}m (Sonder)`
    : config.container_size === "10ft" ? "2.99m × 2.44m"
    : config.container_size === "20ft" ? "6.06m × 2.44m"
    : "12.19m × 2.44m";

  return (
    <div className="w-full bg-slate-900/50 rounded-2xl border border-slate-700/50 p-4 backdrop-blur-sm" data-pdf-preview>
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">2D-Vorschau</span>
        <div className="flex items-center gap-2">
          {config.usage_type && (
            <span className="text-xs text-slate-500 bg-slate-800 px-2 py-0.5 rounded">
              {USAGE_LABEL[config.usage_type]}
            </span>
          )}
          <span className="text-xs text-amber-400 font-mono">{config.container_size}</span>
        </div>
      </div>
      <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full">
        <ellipse cx={svgWidth / 2} cy={offsetY + size.height + 14} rx={size.width / 2 + 18} ry={7} fill="#0f172a" opacity={0.5} />

        {hasBegruenung && (
          <rect x={offsetX} y={offsetY - 8} width={size.width} height={10} rx={2} fill="#4ade80" opacity={0.7} />
        )}
        {roofPoints && (
          <polygon points={roofPoints} fill="#334155" stroke="#f59e0b" strokeWidth={1.5} />
        )}

        {config.has_solar && (
          <>
            <rect x={offsetX + 10} y={offsetY + 6} width={40} height={18} rx={2} fill="#60a5fa" opacity={0.6} stroke="#93c5fd" strokeWidth={1} />
            <line x1={offsetX + 30} y1={offsetY + 6} x2={offsetX + 30} y2={offsetY + 24} stroke="#93c5fd" strokeWidth={0.8} />
            <line x1={offsetX + 10} y1={offsetY + 15} x2={offsetX + 50} y2={offsetY + 15} stroke="#93c5fd" strokeWidth={0.8} />
          </>
        )}

        <rect x={offsetX} y={offsetY} width={size.width} height={size.height} rx={3} fill="#334155" stroke="#475569" strokeWidth={2} />

        {insulationColor && (
          <rect x={offsetX + 4} y={offsetY + 4} width={size.width - 8} height={size.height - 8} rx={2} fill={insulationColor} fillOpacity={0.08} stroke={insulationColor} strokeWidth={1} strokeDasharray="4 2" opacity={0.5} />
        )}

        {Array.from({ length: Math.floor(size.width / 15) }).map((_, i) => (
          <line key={`corr-${i}`} x1={offsetX + 8 + i * 15} y1={offsetY} x2={offsetX + 8 + i * 15} y2={offsetY + size.height} stroke="#475569" strokeWidth={0.5} opacity={0.35} />
        ))}

        <line x1={offsetX} y1={offsetY} x2={offsetX + size.width} y2={offsetY} stroke="#f59e0b" strokeWidth={2.5} />
        <rect x={offsetX} y={offsetY + size.height - 5} width={size.width} height={5} fill={floorColor} opacity={0.55} />

        {innerWalls}
        {doors}
        {windows}

        {config.has_electrics && (
          <g>
            <circle cx={offsetX + size.width - 14} cy={offsetY + 14} r={8} fill="#1e293b" stroke="#fbbf24" strokeWidth={1} />
            <text x={offsetX + size.width - 14} y={offsetY + 18} textAnchor="middle" fontSize="9" fill="#fbbf24">⚡</text>
          </g>
        )}
        {config.has_climate && (
          <g>
            <rect x={offsetX + size.width - 38} y={offsetY - 8} width={18} height={10} rx={2} fill="#38bdf8" opacity={0.8} />
            <text x={offsetX + size.width - 29} y={offsetY - 1} textAnchor="middle" fontSize="6" fill="#0f172a" fontWeight="bold">AC</text>
          </g>
        )}
        {config.has_plumbing && (
          <g>
            <circle cx={offsetX + 14} cy={offsetY + 14} r={8} fill="#1e293b" stroke="#3b82f6" strokeWidth={1} />
            <text x={offsetX + 14} y={offsetY + 18} textAnchor="middle" fontSize="9" fill="#60a5fa">💧</text>
          </g>
        )}
        {config.has_alarm && (
          <circle cx={offsetX + 14} cy={offsetY + 36} r={5} fill="#ef4444" opacity={0.8} />
        )}

        <text x={svgWidth / 2} y={offsetY + size.height + 28} textAnchor="middle" fontSize="10" fill="#64748b" fontFamily="monospace">
          {sizeLabel}
        </text>
      </svg>
    </div>
  );
}