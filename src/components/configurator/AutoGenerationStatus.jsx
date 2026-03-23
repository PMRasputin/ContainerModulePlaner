import React from "react";
import { CheckCircle2, AlertCircle, Zap, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function AutoGenerationStatus({ projectState }) {
  if (!projectState.id) {
    return null;
  }

  const isSaved = !projectState.isDirty;
  const hasFloorplan = !!projectState.floorplan;
  const hasCosts = !!projectState.costs;

  return (
    <div className="bg-slate-800/50 rounded-lg border border-slate-700/30 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">
          Projektstatus
        </h3>
        <Badge
          className={`${
            isSaved
              ? "bg-green-500/20 text-green-300 border-green-500/30"
              : "bg-yellow-500/20 text-yellow-300 border-yellow-500/30"
          }`}
        >
          {isSaved ? "Gespeichert" : "Nicht gespeichert"}
        </Badge>
      </div>

      <div className="space-y-2 text-sm">
        {/* Grundriss */}
        <div className="flex items-center gap-2">
          {hasFloorplan ? (
            <CheckCircle2 className="w-4 h-4 text-green-400" />
          ) : (
            <AlertCircle className="w-4 h-4 text-slate-500" />
          )}
          <span className={hasFloorplan ? "text-slate-300" : "text-slate-500"}>
            Grundriss
            {hasFloorplan &&
              projectState.floorplan.rooms &&
              ` (${projectState.floorplan.rooms.length} Räume)`}
          </span>
        </div>

        {/* Kosten */}
        <div className="flex items-center gap-2">
          {hasCosts ? (
            <CheckCircle2 className="w-4 h-4 text-green-400" />
          ) : (
            <AlertCircle className="w-4 h-4 text-slate-500" />
          )}
          <span className={hasCosts ? "text-slate-300" : "text-slate-500"}>
            Kostenberechnung
            {hasCosts &&
              ` (€${projectState.costs.summary?.total?.toFixed(0)})`}
          </span>
        </div>

        {/* Module */}
        <div className="flex items-center gap-2">
          {projectState.modules.length > 0 ? (
            <CheckCircle2 className="w-4 h-4 text-green-400" />
          ) : (
            <AlertCircle className="w-4 h-4 text-slate-500" />
          )}
          <span
            className={
              projectState.modules.length > 0
                ? "text-slate-300"
                : "text-slate-500"
            }
          >
            Module ({projectState.modules.length})
          </span>
        </div>
      </div>

      {/* Auto-Save Info */}
      {projectState.lastSaved && (
        <div className="text-xs text-slate-500 border-t border-slate-700/30 pt-2 mt-2 flex items-center gap-1">
          <Clock className="w-3 h-3" />
          Zuletzt gespeichert: {projectState.lastSaved.toLocaleTimeString("de-DE")}
        </div>
      )}
    </div>
  );
}