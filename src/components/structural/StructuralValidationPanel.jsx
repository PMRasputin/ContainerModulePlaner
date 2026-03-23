import React, { useMemo } from "react";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import { validateStructure, getRealModules } from "@/lib/structuralValidator";

export default function StructuralValidationPanel({ modules, moduleDefs = {} }) {
  const validation = useMemo(() => {
    return validateStructure(modules, moduleDefs);
  }, [modules, moduleDefs]);

  const realModuleCount = useMemo(() => {
    return getRealModules(modules).length;
  }, [modules]);

  if (validation.summary.total === 0) {
    return (
      <div className="bg-slate-900/50 border border-slate-700/30 rounded-lg p-3">
        <p className="text-xs text-slate-500">Keine Module im Projekt</p>
      </div>
    );
  }

  const { valid, invalid } = validation.summary;

  return (
    <div className="space-y-2">
      {/* Summary Card */}
      <div className={`rounded-lg p-3 border ${
        validation.valid
          ? "bg-green-500/10 border-green-500/30"
          : "bg-red-500/10 border-red-500/30"
      }`}>
        <div className="flex items-center gap-2 mb-2">
          {validation.valid ? (
            <CheckCircle2 className="w-4 h-4 text-green-400 flex-shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
          )}
          <span className={`font-medium text-sm ${
            validation.valid ? "text-green-300" : "text-red-300"
          }`}>
            Statische Plausibilität: {validation.valid ? "✓ Gültig" : "✗ Fehler"}
          </span>
        </div>
        
        <div className="flex gap-4 text-[11px] font-mono">
          <span className="text-slate-400">Module: <span className="text-slate-300">{valid}/{validation.summary.total}</span></span>
          {invalid > 0 && (
            <span className="text-red-400">Fehler: <span className="font-bold">{invalid}</span></span>
          )}
        </div>
      </div>

      {/* Invalid Modules List */}
      {invalid > 0 && (
        <div className="bg-slate-900/50 border border-slate-700/30 rounded-lg overflow-hidden max-h-48 overflow-y-auto">
          <div className="px-3 py-2 bg-slate-900/80 border-b border-slate-700/30 sticky top-0">
            <p className="text-xs font-semibold text-red-400">Problematische Module</p>
          </div>
          <div className="space-y-1 p-2">
            {validation.modules
              .filter(m => !m.valid)
              .map(result => (
                <div key={result.id} className="bg-red-500/5 border border-red-500/20 rounded p-2">
                  <p className="text-[10px] font-mono text-red-400 font-bold mb-1">{result.id}</p>
                  <div className="space-y-0.5">
                    {result.issues.map((issue, i) => (
                      <p key={i} className="text-[9px] text-red-300">• {issue}</p>
                    ))}
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Info: Only Real Modules Validated */}
      <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-2 flex items-start gap-2">
        <Info className="w-3.5 h-3.5 text-blue-400 flex-shrink-0 mt-0.5" />
        <p className="text-[10px] text-blue-300">
          Validierung basiert auf {realModuleCount} echten Modul{realModuleCount !== 1 ? "en" : ""}.
          Visuelle Unterteilungen und Panellinien werden ignoriert.
        </p>
      </div>
    </div>
  );
}