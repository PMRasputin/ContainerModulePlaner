import React, { useState, useMemo } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { DEFAULT_SETTINGS } from "@/components/configurator/costCalculator";
import { calculateInteriorCosts, DEFAULT_INTERIOR_CONFIG } from "@/components/interior/interiorCalculator";
import InteriorConfigPanel from "@/components/interior/InteriorConfigPanel";
import FloorplanPreview from "@/components/interior/FloorplanPreview";
import InteriorCostBreakdown from "@/components/interior/InteriorCostBreakdown";

export default function InteriorConfigurator() {
  const [config, setConfig] = useState({ ...DEFAULT_INTERIOR_CONFIG });

  const { data: settingsRows = [] } = useQuery({
    queryKey: ["admin-settings"],
    queryFn: () => base44.entities.AdminSettings.list(),
  });
  const settings = {
    ...DEFAULT_SETTINGS,
    ...Object.fromEntries(settingsRows.map((s) => [s.key, s.value])),
  };
  const hourlyRate = settings.hourly_rate || 55;

  const costs = useMemo(() => calculateInteriorCosts(config, hourlyRate), [config, hourlyRate]);

  const handleReset = () => {
    setConfig({ ...DEFAULT_INTERIOR_CONFIG });
    toast.success("Konfiguration zurückgesetzt");
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-6 sm:py-10">

        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Innenausbau <span className="text-amber-400">Konfigurator</span>
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              Gestalten Sie den Innenraum Ihres Containers — Kosten werden automatisch berechnet
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleReset}
            className="border-slate-600 text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            <RotateCcw className="w-4 h-4 mr-1.5" />
            Zurücksetzen
          </Button>
        </div>

        {/* 3-column grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

          {/* LEFT — Config Panel */}
          <div className="lg:col-span-3 bg-slate-900/60 rounded-2xl border border-slate-700/50 p-5 backdrop-blur-sm max-h-[calc(100vh-140px)] overflow-y-auto">
            <InteriorConfigPanel config={config} onChange={setConfig} />
          </div>

          {/* CENTER — Floorplan */}
          <div className="lg:col-span-5 space-y-4">
            <FloorplanPreview config={config} />

            {/* Quick stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: "Grundfläche",    value: `${costs.floorArea} m²`              },
                { label: "Montagezeit",    value: `${costs.totalHours} Std.`            },
                { label: "Materialkosten", value: costs.material_cost?.toLocaleString("de-DE") + " €" },
                { label: "Arbeitskosten",  value: costs.labor_cost?.toLocaleString("de-DE") + " €"    },
              ].map(({ label, value }) => (
                <div key={label} className="bg-slate-900/50 rounded-xl border border-slate-700/40 p-3 text-center">
                  <p className="text-lg font-bold font-mono text-amber-400">{value}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* RIGHT — Cost Breakdown */}
          <div className="lg:col-span-4">
            <InteriorCostBreakdown costs={costs} hourlyRate={hourlyRate} />

            {/* Hint panel */}
            <div className="mt-4 bg-amber-500/5 border border-amber-500/20 rounded-xl p-4">
              <p className="text-xs font-semibold text-amber-400 mb-1">Hinweis</p>
              <p className="text-xs text-slate-400 leading-relaxed">
                Die Kosten basieren auf dem Stundensatz von {hourlyRate} €/h (Admin-Einstellungen).
                Außenkosten (Container, Transport, Dämmung) werden im Haupt-Konfigurator berechnet.
              </p>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}