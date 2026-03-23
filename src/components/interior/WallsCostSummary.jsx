import React from "react";
import { getWallsCostBreakdown } from "./wallCostCalculator";

export default function WallsCostSummary({ walls }) {
  const breakdown = getWallsCostBreakdown(walls);

  if (breakdown.count === 0) {
    return (
      <div className="bg-slate-800/40 border border-slate-700/30 rounded-lg p-3">
        <p className="text-xs text-slate-500">Keine Innenwände gezeichnet</p>
      </div>
    );
  }

  return (
    <div className="bg-slate-800/40 border border-slate-700/30 rounded-lg p-3 space-y-1.5">
      <div className="flex justify-between items-center text-[11px]">
        <span className="text-slate-400">Wände:</span>
        <span className="font-mono text-slate-300">{breakdown.count} Stück</span>
      </div>
      <div className="flex justify-between items-center text-[11px]">
        <span className="text-slate-400">Fläche:</span>
        <span className="font-mono text-slate-300">{breakdown.area.toFixed(1)} m²</span>
      </div>
      <div className="pt-2 border-t border-slate-700/30 space-y-1">
        <div className="flex justify-between items-center text-[10px]">
          <span className="text-slate-500">Material:</span>
          <span className="font-mono text-slate-400">€{breakdown.totalMaterial}</span>
        </div>
        <div className="flex justify-between items-center text-[10px]">
          <span className="text-slate-500">Ständer:</span>
          <span className="font-mono text-slate-400">€{breakdown.totalStructure}</span>
        </div>
        <div className="flex justify-between items-center text-[10px]">
          <span className="text-slate-500">Beschlag:</span>
          <span className="font-mono text-slate-400">€{breakdown.totalHardware}</span>
        </div>
      </div>
      <div className="flex justify-between items-center text-sm font-bold pt-2 border-t border-slate-700/30">
        <span className="text-slate-300">Gesamt:</span>
        <span className="text-amber-400 font-mono">€{breakdown.total}</span>
      </div>
    </div>
  );
}