import React, { useState } from "react";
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

export default function AIRecommendations({ config, projectName }) {
  const [loading, setLoading] = useState(false);
  const [recommendations, setRecommendations] = useState(null);
  const [error, setError] = useState(null);

  const generateRecommendations = async () => {
    if (!config) return;

    try {
      setLoading(true);
      setError(null);

      const usageType = USAGE_DESCRIPTIONS[config.usage_type] || config.usage_type;

      const prompt = `Du bist ein Experte für modulare Container-Architektur und Raumplanung.

AKTUELLE KONFIGURATION:
- Containertyp: ${config.container_size}
${config.custom_length ? `- Länge: ${config.custom_length}m` : ""}
${config.custom_width ? `- Breite: ${config.custom_width}m` : ""}
- Nutzungstyp: ${usageType}
- Wandmaterial: ${config.wall_material}
- Dämmung: ${config.insulation}
- Bodenbelag: ${config.floor_material}
- Dachtyp: ${config.roof_type}
- Türen: ${config.doors_count || 1}x
- Fenster: ${config.windows_count || 0}x
- Klimaanlage: ${config.has_climate ? "Ja" : "Nein"}
- Elektrik: ${config.has_electrics ? "Ja" : "Nein"}
- Solaranlage: ${config.has_solar ? "Ja" : "Nein"}

Gib konkrete KI-Empfehlungen als JSON zurück:
{
  "layoutOptimization": [
    {
      "title": "Empfehlung",
      "description": "Detaillierte Beschreibung",
      "priority": 1-3,
      "impact": "high|medium|low"
    }
  ],
  "spaceUsage": [
    {
      "title": "Empfehlung",
      "description": "Detaillierte Beschreibung",
      "priority": 1-3,
      "impact": "high|medium|low"
    }
  ],
  "summary": "Kurze Zusammenfassung"
}

Fokus auf praktische, umsetzbare Verbesserungen für "${usageType}".`;

      const response = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            layoutOptimization: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  description: { type: "string" },
                  priority: { type: "number" },
                  impact: { type: "string" },
                },
              },
            },
            spaceUsage: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  description: { type: "string" },
                  priority: { type: "number" },
                  impact: { type: "string" },
                },
              },
            },
            summary: { type: "string" },
          },
        },
      });

      setRecommendations(response);
      toast.success("KI-Empfehlungen generiert!");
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
    <div className="space-y-4">
      {!recommendations ? (
        <Card className="bg-slate-800/50 border-slate-700">
          <CardContent className="pt-6">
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
                    Analysiere...
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4 mr-2" />
                    KI-Empfehlungen generieren
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {/* Summary */}
          <Card className="bg-slate-800/50 border-slate-700">
            <CardContent className="pt-6">
              <p className="text-xs text-slate-300 leading-relaxed">
                {recommendations.summary}
              </p>
            </CardContent>
          </Card>

          {/* Layout Optimization */}
          {recommendations.layoutOptimization?.length > 0 && (
            <Card className="bg-slate-800/50 border-slate-700">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm text-slate-200 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-400" />
                  Raumaufteilung
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {recommendations.layoutOptimization
                  .sort((a, b) => a.priority - b.priority)
                  .map((rec, idx) => (
                    <div
                      key={idx}
                      className="bg-slate-700/30 rounded-lg p-3 border border-slate-700/50"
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
              </CardContent>
            </Card>
          )}

          {/* Space Usage */}
          {recommendations.spaceUsage?.length > 0 && (
            <Card className="bg-slate-800/50 border-slate-700">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm text-slate-200 flex items-center gap-2">
                  <Zap className="w-4 h-4 text-amber-400" />
                  Nutzungsoptimierung
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {recommendations.spaceUsage
                  .sort((a, b) => a.priority - b.priority)
                  .map((rec, idx) => (
                    <div
                      key={idx}
                      className="bg-slate-700/30 rounded-lg p-3 border border-slate-700/50"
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
              </CardContent>
            </Card>
          )}

          {/* Regenerate */}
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
  );
}