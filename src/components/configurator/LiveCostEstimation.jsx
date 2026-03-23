import React, { useState, useMemo, useEffect } from "react";
import { TrendingUp, TrendingDown } from "lucide-react";
import { calculateCosts, getContainerArea, DEFAULT_SETTINGS } from "@/components/configurator/costCalculator";

export default function LiveCostEstimation({ config, interiorConfig, prevConfig, settings = DEFAULT_SETTINGS }) {
  const [deltaHistory, setDeltaHistory] = useState([]);
  const [showDelta, setShowDelta] = useState(false);

  // Aktuelle Kosten berechnen
  const currentCosts = useMemo(() => calculateCosts(config, settings), [config, settings]);

  // Vorherige Kosten berechnen (für Delta)
  const prevCosts = useMemo(() => {
    if (prevConfig) return calculateCosts(prevConfig, settings);
    return currentCosts;
  }, [prevConfig, settings]);

  // Delta berechnen
  const totalDelta = useMemo(() => {
    const delta = currentCosts.total - prevCosts.total;
    return delta;
  }, [currentCosts, prevCosts]);

  // Delta-Animation triggern
  useEffect(() => {
    if (Math.abs(totalDelta) > 0) {
      setShowDelta(true);
      const timer = setTimeout(() => setShowDelta(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [totalDelta]);

  // Vereinfachte Kostenaufschlüsselung
  const costBreakdown = useMemo(() => {
    const { floor: floorArea } = getContainerArea(config);
    
    return [
      {
        label: "Grundstruktur",
        cost: currentCosts.material * 0.25,
        icon: "🏗️"
      },
      {
        label: "Wände & Fassade",
        cost: currentCosts.material * 0.30,
        icon: "🧱"
      },
      {
        label: "Boden",
        cost: currentCosts.material * 0.15,
        icon: "🔲"
      },
      {
        label: "Öffnungen (Fenster & Türen)",
        cost: currentCosts.material * 0.15,
        icon: "🪟"
      },
      {
        label: "Innenausbau",
        cost: currentCosts.material * 0.10,
        icon: "🛋️"
      },
      {
        label: "Elektro",
        cost: config.has_electrics ? 2200 : 0,
        icon: "⚡"
      },
      {
        label: "Sanitär",
        cost: config.has_plumbing ? 2800 : 0,
        icon: "🚰"
      },
    ].filter(item => item.cost > 0);
  }, [config, currentCosts]);

  // Metriken
  const pricePerM2 = useMemo(() => {
    const { floor } = getContainerArea(config);
    return floor > 0 ? currentCosts.total / floor : 0;
  }, [config, currentCosts]);

  const isPositiveDelta = totalDelta > 0;

  return (
    <div className="bg-slate-900/70 border border-slate-700/50 rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-700/50 bg-slate-900/50">
        <h2 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Kostenschätzung</h2>
      </div>

      {/* Content */}
      <div className="p-4 space-y-4">
        {/* Gesamtpreis - Highlighted */}
        <div className="relative">
          <div className="bg-gradient-to-r from-amber-500/10 to-amber-600/10 border border-amber-500/30 rounded-xl p-4">
            <p className="text-xs text-amber-200/70 uppercase tracking-wider mb-1">Gesamtpreis</p>
            <div className="flex items-baseline gap-2">
              <p className="text-3xl font-bold text-amber-400">
                €{currentCosts.total.toLocaleString("de-DE", { maximumFractionDigits: 0 })}
              </p>
            </div>
            
            {/* Delta Feedback */}
            {showDelta && totalDelta !== 0 && (
              <div className={`absolute top-2 right-2 flex items-center gap-1 px-3 py-1 rounded-lg text-sm font-semibold animate-pulse ${
                isPositiveDelta 
                  ? "bg-red-500/20 text-red-300" 
                  : "bg-green-500/20 text-green-300"
              }`}>
                {isPositiveDelta ? (
                  <TrendingUp className="w-4 h-4" />
                ) : (
                  <TrendingDown className="w-4 h-4" />
                )}
                {isPositiveDelta ? "+" : ""}{totalDelta.toLocaleString("de-DE", { maximumFractionDigits: 0 })} €
              </div>
            )}
          </div>
        </div>

        {/* Preis-Metriken */}
        <div className="grid grid-cols-2 gap-2">
          <div className="bg-slate-900/50 border border-slate-700/30 rounded-lg p-3">
            <p className="text-xs text-slate-500 mb-1">Preis pro m²</p>
            <p className="text-lg font-semibold text-slate-200">
              €{pricePerM2.toLocaleString("de-DE", { maximumFractionDigits: 0 })}
            </p>
          </div>
          <div className="bg-slate-900/50 border border-slate-700/30 rounded-lg p-3">
            <p className="text-xs text-slate-500 mb-1">Lieferzeit</p>
            <p className="text-lg font-semibold text-slate-200">
              {currentCosts.deliveryWeeks}W {currentCosts.deliveryDays > 0 ? `+${currentCosts.deliveryDays}T` : ""}
            </p>
          </div>
        </div>

        {/* Kostenaufschlüsselung */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Kostenaufschlüsselung</p>
          <div className="space-y-1.5">
            {costBreakdown.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between p-2 bg-slate-900/50 hover:bg-slate-900/70 rounded-lg transition-colors">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <span className="text-base">{item.icon}</span>
                  <span className="text-xs text-slate-400 truncate">{item.label}</span>
                </div>
                <span className="font-semibold text-slate-200 ml-2">
                  €{item.cost.toLocaleString("de-DE", { maximumFractionDigits: 0 })}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Info */}
        <div className="pt-2 border-t border-slate-700/30">
          <p className="text-xs text-slate-500">
            Die Kosten werden automatisch aktualisiert. Alle Preise sind Schätzungen.
          </p>
        </div>
      </div>
    </div>
  );
}