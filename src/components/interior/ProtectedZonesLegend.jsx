import React from "react";
import { Info } from "lucide-react";

/**
 * Visual legend explaining protected zones for wall drawing
 */
export default function ProtectedZonesLegend() {
  return (
    <div className="bg-slate-900/50 border border-slate-700/40 rounded-lg p-3 space-y-2">
      <div className="flex items-start gap-2">
        <Info className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
        <div className="text-[11px] space-y-2 flex-1">
          <p className="font-semibold text-slate-300">Schutzzone-Visualisierung:</p>
          
          <div className="space-y-1.5 pl-2 border-l border-slate-700/50">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-sm bg-orange-600/40 border border-orange-600/60"></div>
              <span className="text-slate-400"><strong>Orange:</strong> Türöffnung + Abstand</span>
            </div>
            
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-sm bg-pink-600/40 border border-pink-600/60"></div>
              <span className="text-slate-400"><strong>Rosa:</strong> Fensteröffnung + Puffer</span>
            </div>

            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-sm bg-green-600/40"></div>
              <span className="text-slate-400"><strong>Grün:</strong> Wand kann platziert werden</span>
            </div>

            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-sm bg-red-600/40"></div>
              <span className="text-slate-400"><strong>Rot:</strong> Platzierung ungültig</span>
            </div>
          </div>

          <p className="text-slate-500 italic pt-1">
            Wände können nicht durch Öffnungen oder in Schutzzonenbereiche platziert werden.
          </p>
        </div>
      </div>
    </div>
  );
}