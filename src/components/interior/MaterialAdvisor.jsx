import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Loader2, Sparkles, Check } from "lucide-react";
import { toast } from "sonner";

export default function MaterialAdvisor({ config, onApply }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [recommendations, setRecommendations] = useState(null);

  const getMaterialContext = () => {
    return `
Aktuelle Innenausbau-Konfiguration:
- Bodenbelag: ${config.floor_type || "Nicht gewählt"}
- Wandmaterial: ${config.wall_type || "Nicht gewählt"}
- Deckensystem: ${config.ceiling_type || "Nicht gewählt"}
- Isolierung: ${config.insulation_type || "Keine"}
- Elektrik: ${config.has_electrics ? "Ja" : "Nein"}
- Sanitär: ${config.has_plumbing ? "Ja" : "Nein"}
- Möbel: ${config.furniture_style || "Nicht gewählt"}
    `.trim();
  };

  const requestRecommendations = async () => {
    setLoading(true);
    try {
      const response = await base44.integrations.Core.InvokeLLM({
        prompt: `Du bist ein Experte für Container-Innenausbau und nachhaltige Materialauswahl.

${getMaterialContext()}

Basierend auf dieser Konfiguration, empfehle 3-5 konkrete Materialverbesserungen, die folgende Faktoren berücksichtigen:
1. NACHHALTIGKEIT: Öko-freundliche, recycelbare oder lokale Materialien
2. KOSTEN: Kostenoptimierung ohne Qualitätsverlust
3. LANGLEBIGKEIT: Haltbare Materialien für lange Lebensdauer

Für jede Empfehlung gib folgende Informationen:
- Material-Name und aktuelle Alternative
- Nachhaltigkeitsvorteil (kurz)
- Kostenfolge (+/-%)
- Haltbarkeit in Jahren
- Konkrete Anwendung

Antworte im JSON-Format mit einem Array "recommendations" von Objekten.`,
        response_json_schema: {
          type: "object",
          properties: {
            recommendations: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  material: { type: "string" },
                  current: { type: "string" },
                  sustainability: { type: "string" },
                  costChange: { type: "string" },
                  durability: { type: "number" },
                  application: { type: "string" },
                }
              }
            }
          }
        }
      });

      setRecommendations(response);
      toast.success("KI-Empfehlungen geladen!");
    } catch (error) {
      toast.error("Fehler beim Abrufen der Empfehlungen");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleApplyRecommendation = (recommendation) => {
    if (onApply) {
      onApply(recommendation);
      toast.success(`${recommendation.material} angewendet!`);
    }
  };

  return (
    <>
      <Button
        onClick={() => {
          setOpen(true);
          if (!recommendations) requestRecommendations();
        }}
        className="w-full gap-2 bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500"
      >
        <Sparkles className="w-4 h-4" />
        KI-Materialberatung
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bg-slate-900 border-slate-700 text-white max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-emerald-400" />
              KI-Materialberater
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Nachhaltige Materialempfehlungen basierend auf Nachhaltigkeit, Kosten und Langlebigkeit
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <div className="text-center">
                  <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-emerald-400" />
                  <p className="text-sm text-slate-400">Analysiere Konfiguration...</p>
                </div>
              </div>
            ) : recommendations?.recommendations ? (
              <div className="space-y-3">
                {recommendations.recommendations.map((rec, idx) => (
                  <div
                    key={idx}
                    className="border border-slate-700 bg-slate-800/50 rounded-lg p-4 hover:border-emerald-500/50 transition-all"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h3 className="font-semibold text-emerald-400">{rec.material}</h3>
                        <p className="text-xs text-slate-400">
                          Ersetzt: <span className="text-slate-300">{rec.current}</span>
                        </p>
                      </div>
                      <Button
                        size="sm"
                        onClick={() => handleApplyRecommendation(rec)}
                        className="gap-1 bg-emerald-600 hover:bg-emerald-500 h-7 text-xs"
                      >
                        <Check className="w-3 h-3" />
                        Anwenden
                      </Button>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-xs mb-3">
                      <div className="bg-slate-900/60 rounded p-2">
                        <p className="text-slate-500">Nachhaltigkeit</p>
                        <p className="text-emerald-300 font-semibold">{rec.sustainability}</p>
                      </div>
                      <div className="bg-slate-900/60 rounded p-2">
                        <p className="text-slate-500">Kostenfolge</p>
                        <p className={`font-semibold ${rec.costChange.includes("+") ? "text-red-400" : "text-green-400"}`}>
                          {rec.costChange}
                        </p>
                      </div>
                      <div className="bg-slate-900/60 rounded p-2">
                        <p className="text-slate-500">Haltbarkeit</p>
                        <p className="text-blue-300 font-semibold">{rec.durability} Jahre</p>
                      </div>
                    </div>

                    <p className="text-xs text-slate-300 border-t border-slate-700 pt-2">
                      <span className="text-slate-500">Anwendung: </span>{rec.application}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-slate-400">Keine Empfehlungen verfügbar</p>
                <Button
                  size="sm"
                  onClick={requestRecommendations}
                  className="mt-3 gap-1"
                >
                  <Sparkles className="w-3 h-3" />
                  Erneut versuchen
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}