import React from "react";
import { AlertCircle, CheckCircle2, AlertTriangle } from "lucide-react";

const STATUS_CONFIG = {
  valid: {
    icon: CheckCircle2,
    color: "text-green-400",
    bg: "bg-green-500/10",
    border: "border-green-500/30",
    label: "Plausibel",
  },
  warning: {
    icon: AlertTriangle,
    color: "text-yellow-400",
    bg: "bg-yellow-500/10",
    border: "border-yellow-500/30",
    label: "Überprüfen",
  },
  invalid: {
    icon: AlertCircle,
    color: "text-red-400",
    bg: "bg-red-500/10",
    border: "border-red-500/30",
    label: "Nicht zulässig",
  },
};

export default function BuildingStatus({ validation, stats }) {
  const config = STATUS_CONFIG[validation.status];
  const Icon = config.icon;

  return (
    <div className={`${config.bg} border ${config.border} rounded-xl p-4`}>
      <div className="flex items-start gap-3">
        <Icon className={`w-5 h-5 ${config.color} mt-0.5`} />
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <p className={`text-sm font-semibold ${config.color}`}>{config.label}</p>
          </div>
          {validation.message && (
            <p className="text-xs text-slate-400 mt-1">{validation.message}</p>
          )}

          {/* Statistiken */}
          <div className="grid grid-cols-2 gap-2 mt-3">
            <div className="bg-slate-800/50 rounded px-2 py-1.5">
              <p className="text-[10px] text-slate-500">Module</p>
              <p className="text-sm font-semibold text-slate-200">{stats.moduleCount}</p>
            </div>
            <div className="bg-slate-800/50 rounded px-2 py-1.5">
              <p className="text-[10px] text-slate-500">Geschosse</p>
              <p className="text-sm font-semibold text-slate-200">{stats.levels}</p>
            </div>
            <div className="bg-slate-800/50 rounded px-2 py-1.5">
              <p className="text-[10px] text-slate-500">Grundfläche</p>
              <p className="text-sm font-semibold text-slate-200">
                {stats.totalLength.toFixed(1)}m × {stats.totalWidth.toFixed(1)}m
              </p>
            </div>
            <div className="bg-slate-800/50 rounded px-2 py-1.5">
              <p className="text-[10px] text-slate-500">Nutzfläche</p>
              <p className="text-sm font-semibold text-slate-200">{stats.totalArea.toFixed(0)} m²</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}