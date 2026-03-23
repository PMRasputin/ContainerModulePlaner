import React from "react";
import { AlertCircle, AlertTriangle, Info, CheckCircle2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function CollisionWarnings({ validationResult, onDismiss }) {
  if (!validationResult) return null;

  const { valid, issues = [], warnings = [], infos = [], hasCollisions, summary } = validationResult;

  // Keine Meldungen → nur ok-Status zeigen
  if (valid && warnings.length === 0 && infos.length === 0) {
    return (
      <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-3 flex items-start gap-2">
        <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-medium text-green-300">✓ Grundriss ist valide</p>
          <p className="text-xs text-green-400/70 mt-1">
            {summary?.totalOpenings || 0} Öffnung(en) ohne Konflikte
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {/* KRITISCHE FEHLER */}
      {issues.length > 0 && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-semibold text-red-300 mb-2">Kritische Fehler ({issues.length})</p>
              <div className="space-y-1">
                {issues.map((issue, idx) => (
                  <div key={idx} className="text-xs text-red-200 bg-red-900/30 rounded px-2 py-1">
                    {issue.message}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* WARNUNGEN */}
      {warnings.length > 0 && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-3">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-semibold text-amber-300 mb-2">Warnungen ({warnings.length})</p>
              <div className="space-y-1">
                {warnings.map((warning, idx) => (
                  <div key={idx} className="text-xs text-amber-200 bg-amber-900/30 rounded px-2 py-1">
                    {warning.message}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* INFORMATIONEN */}
      {infos.length > 0 && (
        <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3">
          <div className="flex items-start gap-2">
            <Info className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-semibold text-blue-300 mb-2">Hinweise ({infos.length})</p>
              <div className="space-y-1">
                {infos.map((info, idx) => (
                  <div key={idx} className="text-xs text-blue-200 bg-blue-900/30 rounded px-2 py-1">
                    {info.message}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ZUSAMMENFASSUNG */}
      {summary && (
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-3 text-xs text-slate-300">
          <p className="font-mono">
            {summary.totalOpenings} Öffnung(en): {summary.doors}× Türen, {summary.windows}× Fenster
            {summary.collisions > 0 && <span className="text-red-400 font-semibold"> • {summary.collisions} Kollision(en)</span>}
            {summary.spacingWarnings > 0 && <span className="text-amber-400 font-semibold"> • {summary.spacingWarnings} Abstand-Warnung(en)</span>}
          </p>
        </div>
      )}
    </div>
  );
}

/**
 * Inline-Status-Indikator für die Werkzeugleiste
 */
export function CollisionStatusIndicator({ validationResult }) {
  if (!validationResult) return null;

  const { valid, issues = [], warnings = [], hasCollisions } = validationResult;

  const hasErrors = issues.length > 0;
  const hasWarnings = warnings.length > 0;

  if (hasErrors) {
    return (
      <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-red-500/20 border border-red-500/30">
        <AlertCircle className="w-4 h-4 text-red-400" />
        <span className="text-xs font-medium text-red-300">{issues.length} Fehler</span>
      </div>
    );
  }

  if (hasWarnings) {
    return (
      <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-amber-500/20 border border-amber-500/30">
        <AlertTriangle className="w-4 h-4 text-amber-400" />
        <span className="text-xs font-medium text-amber-300">{warnings.length} Warnungen</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-green-500/20 border border-green-500/30">
      <CheckCircle2 className="w-4 h-4 text-green-400" />
      <span className="text-xs font-medium text-green-300">OK</span>
    </div>
  );
}