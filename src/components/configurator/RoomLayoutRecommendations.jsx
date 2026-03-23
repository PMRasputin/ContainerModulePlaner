import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Lightbulb, AlertCircle, CheckCircle2, Zap } from "lucide-react";
import { toast } from "sonner";

const USAGE_DESCRIPTIONS = {
  buero: "Büro und Verwaltung",
  lager: "Lagerfläche",
  wohnen: "Wohnraum",
  sanitaer: "Sanitäreinrichtung",
  technik: "Technischer Raum",
};

export default function RoomLayoutRecommendations({ config, elements, projectName }) {
  const [loading, setLoading] = useState(false);
  const [recommendations, setRecommendations] = useState(null);
  const [error, setError] = useState(null);

  const generateRecommendations = async () => {
    if (!config) return;

    try {
      setLoading(true);
      setError(null);

      // Build context about current configuration
      const windowCount = elements?.filter(e => e.kind === "window").length || 0;
      const doorCount = elements?.filter(e => e.kind === "door").length || 0;
      const usageType = USAGE_DESCRIPTIONS[config.usage_type] || config.usage_type;

      const prompt = `Du bist ein Experte für modulare Container-Architektur und Energieeffizienz.

AKTUELLE KONFIGURATION:
- Kontainertyp: ${config.container_size}
${config.custom_length ? `- Länge: ${config.custom_length}m` : ""}
${config.custom_width ? `- Breite: ${config.custom_width}m` : ""}
- Nutzungstyp: ${usageType}
- Wandmaterial: ${config.wall_material}
- Dämmung: ${config.insulation}
- Bodenbelag: ${config.floor_material}
- Dachtyp: ${config.roof_type}
- Fenster vorhanden: ${windowCount}x
- Türen vorhanden: ${doorCount}x
- Klimaanlage: ${config.has_climate ? "Ja" : "Nein"}
- Elektrik: ${config.has_electrics ? "Ja" : "Nein"}
- Solaranlage: ${config.has_solar ? "Ja" : "Nein"}

Gib konkrete Empfehlungen als JSON zurück mit folgender Struktur:
{
  "energyEfficiency": [
    {
      "title": "Empfehlung",
      "description": "Kurze Beschreibung",
      "impact": "high|medium|low",
      "priority": 1-3
    }
  ],
  "spaceOptimization": [
    {
      "title": "Empfehlung",
      "description": "Kurze Beschreibung",
      "impact": "high|medium|low",
      "priority": 1-3
    }
  ],
  "summary": "Kurze Zusammenfassung der wichtigsten Punkte"
}

Fokus auf:
1. Energieeffizienz (Dämmung, Fensterplatzierung, Wärmeverluste)
2. Raumnutzung (Funktionsbereiche, Verkehrswege, Tageslicht)
3. Praktische Umsetzbarkeit`;

      const response = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            energyEfficiency: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  description: { type: "string" },
                  impact: { type: "string", enum: ["high", "medium", "low"] },
                  priority: { type: "number" },
                },
              },
            },
            spaceOptimization: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  description: { type: "string" },
                  impact: { type: "string", enum: ["high", "medium", "low"] },
                  priority: { type: "number" },
                },
              },
            },
            summary: { type: "string" },
          },
        },
      });

      setRecommendations(response);
      toast.success("Empfehlungen generiert!");
    } catch (err) {
      console.error("KI-Fehler:", err);
      setError("Fehler beim Generieren der Empfehlungen. Bitte versuche es später erneut.");
      toast.error("Empfehlungen konnten nicht generiert werden");
    } finally {
      setLoading(false);
    }
  };

  const getImpactColor = (impact) => {
    switch (impact) {
      case "high":
        return "bg-red-500/20 text-red-300 border-red-500/30";
      case "medium":
        return "bg-amber-500/20 text-amber-300 border-amber-500/30";
      case "low":
        return "bg-blue-500/20 text-blue-300 border-blue-500/30";
      default:
        return "bg-slate-500/20 text-slate-300 border-slate-500/30";
    }
  };

  const getImpactLabel = (impact) => {
    switch (impact) {
      case "high":
        return "Hoher Impact";
      case "medium":
        return "Mittlerer Impact";
      case "low":
        return "Niedriger Impact";
      default:
        return impact;
    }
  };

  return (
    <div className="bg-slate-900/70 border border-slate-700/50 rounded-2xl overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-700/50 bg-slate-900/50">
        <div className="flex items-center gap-2">
          <Lightbulb className="w-4 h-4 text-amber-400" />
          <h2 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
            KI-Raumaufteilungs-Empfehlungen
          </h2>
        </div>
        <p className="text-[10px] text-slate-600 mt-1">
          Basierend auf Energieeffizienz & Raumnutzung optimiert
        </p>
      </div>

      <div className="p-4 space-y-4">
        {!recommendations ? (
          <div className="flex flex-col gap-3">
            <p className="text-xs text-slate-400">
              {projectName && `Projekt "${projectName}"`} - Klicke unten, um KI-gestützte Empfehlungen zu generieren.
            </p>
            <Button
              onClick={generateRecommendations}
              disabled={loading}
              className="w-full bg-amber-500 hover:bg-amber-400 text-slate-900 font-semibold h-9 text-sm"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Analysiere Konfiguration...
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4 mr-2" />
                  Empfehlungen generieren
                </>
              )}
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Summary */}
            <div className="bg-slate-800/50 rounded-lg border border-slate-700/30 p-3">
              <p className="text-xs text-slate-300 leading-relaxed">
                {recommendations.summary}
              </p>
            </div>

            {/* Energy Efficiency */}
            {recommendations.energyEfficiency?.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-slate-200 flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-green-400" />
                  Energieeffizienz
                </h3>
                <div className="space-y-2">
                  {recommendations.energyEfficiency
                    .sort((a, b) => a.priority - b.priority)
                    .map((rec, idx) => (
                      <div
                        key={idx}
                        className="bg-slate-800/30 rounded-lg p-3 border border-slate-700/30"
                      >
                        <div className="flex items-start gap-2">
                          <Badge className={`shrink-0 text-[10px] h-5 ${getImpactColor(rec.impact)}`}>
                            {getImpactLabel(rec.impact)}
                          </Badge>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-slate-200">{rec.title}</p>
                            <p className="text-[10px] text-slate-400 mt-1">{rec.description}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Space Optimization */}
            {recommendations.spaceOptimization?.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-slate-200 flex items-center gap-2">
                  <Zap className="w-3.5 h-3.5 text-amber-400" />
                  Raumoptimierung
                </h3>
                <div className="space-y-2">
                  {recommendations.spaceOptimization
                    .sort((a, b) => a.priority - b.priority)
                    .map((rec, idx) => (
                      <div
                        key={idx}
                        className="bg-slate-800/30 rounded-lg p-3 border border-slate-700/30"
                      >
                        <div className="flex items-start gap-2">
                          <Badge className={`shrink-0 text-[10px] h-5 ${getImpactColor(rec.impact)}`}>
                            {getImpactLabel(rec.impact)}
                          </Badge>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-slate-200">{rec.title}</p>
                            <p className="text-[10px] text-slate-400 mt-1">{rec.description}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Regenerate Button */}
            <Button
              onClick={generateRecommendations}
              disabled={loading}
              variant="outline"
              className="w-full border-slate-600 text-slate-300 hover:bg-slate-800 h-8 text-xs"
            >
              {loading ? "Wird aktualisiert..." : "Empfehlungen aktualisieren"}
            </Button>
          </div>
        )}

        {error && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 flex gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <p className="text-xs text-red-300">{error}</p>
          </div>
        )}
      </div>
    </div>
  );
}