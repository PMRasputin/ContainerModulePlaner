import React, { useState, useMemo } from "react";
import { AlertCircle, CheckCircle2, Zap } from "lucide-react";
import { cleanupFloorplan } from "@/lib/floorplanAutoLayout";
import { Button } from "@/components/ui/button";

export default function FloorplanValidator({ config, elements, walls, modules, onCleanup }) {
  const [showDetails, setShowDetails] = useState(false);

  const validation = useMemo(() => {
    return cleanupFloorplan({
      elements,
      walls,
      modules,
      rooms: config.rooms || []
    });
  }, [config, elements, walls, modules]);

  if (validation.valid && validation.warnings.length === 0) {
    return (
      <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-3 flex items-center gap-2">
        <CheckCircle2 className="w-4 h-4 text-green-400 flex-shrink-0" />
        <span className="text-sm text-green-300">Grundriss ist sauber und validiert</span>
      </div>
    );
  }

  const hasErrors = !validation.valid;
  const hasWarnings = validation.warnings.length > 0;

  return (
    <div className="space-y-2">
      {/* Errors */}
      {hasErrors && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 space-y-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
            <span className="text-sm font-medium text-red-300">Platzierungsfehler</span>
          </div>
          <div className="space-y-1">
            {validation.errors.map((error, i) => (
              <p key={i} className="text-xs text-red-400">• {error}</p>
            ))}
          </div>
        </div>
      )}

      {/* Warnings */}
      {hasWarnings && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-3 space-y-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-400 flex-shrink-0" />
            <span className="text-sm font-medium text-amber-300">Warnungen</span>
          </div>
          <div className="space-y-1">
            {validation.warnings.map((warning, i) => (
              <p key={i} className="text-xs text-amber-400">• {warning}</p>
            ))}
          </div>
        </div>
      )}

      {/* Auto-cleanup button */}
      {(hasErrors || hasWarnings) && (
        <Button
          onClick={() => {
            onCleanup(validation);
          }}
          className="w-full gap-2 text-xs"
          variant="outline"
        >
          <Zap className="w-3.5 h-3.5" />
          Automatisch bereinigen
        </Button>
      )}

      {/* Details toggle */}
      <button
        onClick={() => setShowDetails(!showDetails)}
        className="text-xs text-slate-500 hover:text-slate-300 transition-colors"
      >
        {showDetails ? "Details verbergen" : "Details anzeigen"}
      </button>

      {showDetails && (
        <div className="bg-slate-900/50 border border-slate-700/30 rounded-lg p-3 text-[10px] space-y-2 max-h-48 overflow-y-auto">
          <div>
            <p className="font-mono text-slate-400 mb-1">Öffnungen: {validation.elements.length}</p>
            {validation.elements.filter(e => !e.validated).map((e, i) => (
              <p key={i} className="text-red-400">
                {e.type} @ {e.wall}: {e.validationError}
              </p>
            ))}
          </div>
          <div>
            <p className="font-mono text-slate-400 mb-1">Innenwände: {validation.walls.length}</p>
            {validation.walls.filter(w => !w.validated).map((w, i) => (
              <p key={i} className="text-red-400">
                Wand {i}: {w.validationError}
              </p>
            ))}
          </div>
          <div>
            <p className="font-mono text-slate-400 mb-1">Abmessungen: {validation.dimensions.outer.length + validation.dimensions.walls.length}</p>
          </div>
        </div>
      )}
    </div>
  );
}