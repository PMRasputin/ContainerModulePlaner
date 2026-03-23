import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Sparkles, Check, X, Loader2, ChevronDown, ChevronUp } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";

export default function AIAssistant({ config, onApplyRecommendations }) {
  const [recommendations, setRecommendations] = useState(null);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(true);

  useEffect(() => {
    // Generiere Empfehlungen automatisch bei Änderung des Nutzungstyps
    if (config.usage_type) {
      generateRecommendations();
    }
  }, [config.usage_type]);

  const generateRecommendations = async () => {
    setLoading(true);
    try {
      const prompt = `Du bist ein Experte für Containerausbau und Modulbau. Ein Kunde möchte einen Container für folgenden Zweck nutzen: "${config.usage_type}".

Containergröße: ${config.container_size}
Aktuelle Konfiguration:
- Wandmaterial: ${config.wall_material || 'nicht gewählt'}
- Dämmung: ${config.insulation || 'nicht gewählt'}
- Bodenmaterial: ${config.floor_material || 'nicht gewählt'}
- Dachtyp: ${config.roof_type || 'nicht gewählt'}

Bitte analysiere den Nutzungszweck und gib konkrete, praxisnahe Empfehlungen für:
1. Wandmaterial (Optionen: standard_stahl, sandwich_panel, holzverkleidung, gipskarton)
2. Dämmung (Optionen: keine, standard_mineralwolle, premium_pu_schaum, oeko_hanf)
3. Bodenmaterial (Optionen: standard_sperrholz, vinyl, epoxidharz, fliesen)
4. Dachtyp (Optionen: standard_flachdach, pultdach, satteldach, begruenung)
5. Technische Ausstattung (has_electrics, has_climate, has_plumbing, has_fire_protection, has_alarm, has_solar)

Gib deine Antwort als JSON zurück.`;

      const response = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            reasoning: { type: "string" },
            recommendations: {
              type: "object",
              properties: {
                wall_material: { type: "string" },
                insulation: { type: "string" },
                floor_material: { type: "string" },
                roof_type: { type: "string" },
                has_electrics: { type: "boolean" },
                has_climate: { type: "boolean" },
                has_plumbing: { type: "boolean" },
                has_fire_protection: { type: "boolean" },
                has_alarm: { type: "boolean" },
                has_solar: { type: "boolean" }
              }
            },
            explanation: {
              type: "object",
              properties: {
                wall_material: { type: "string" },
                insulation: { type: "string" },
                floor_material: { type: "string" },
                roof_type: { type: "string" },
                technical: { type: "string" }
              }
            }
          }
        }
      });

      setRecommendations(response);
    } catch (error) {
      toast.error("Fehler beim Generieren der Empfehlungen");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const applyRecommendations = () => {
    if (recommendations?.recommendations) {
      onApplyRecommendations(recommendations.recommendations);
      toast.success("Empfehlungen übernommen!");
    }
  };

  const getUsageTypeLabel = (type) => {
    const labels = {
      buero: "Büro",
      lager: "Lager",
      wohnen: "Wohnen",
      sanitaer: "Sanitär",
      technik: "Technik"
    };
    return labels[type] || type;
  };

  const getMaterialLabel = (category, value) => {
    const labels = {
      wall_material: {
        standard_stahl: "Standard Stahl",
        sandwich_panel: "Sandwich-Panel",
        holzverkleidung: "Holzverkleidung",
        gipskarton: "Gipskarton"
      },
      insulation: {
        keine: "Keine",
        standard_mineralwolle: "Standard Mineralwolle",
        premium_pu_schaum: "Premium PU-Schaum",
        oeko_hanf: "Öko Hanf"
      },
      floor_material: {
        standard_sperrholz: "Standard Sperrholz",
        vinyl: "Vinyl",
        epoxidharz: "Epoxidharz",
        fliesen: "Fliesen"
      },
      roof_type: {
        standard_flachdach: "Standard Flachdach",
        pultdach: "Pultdach",
        satteldach: "Satteldach",
        begruenung: "Begrünung"
      }
    };
    return labels[category]?.[value] || value;
  };

  if (!config.usage_type) {
    return null;
  }

  return (
    <div className="bg-gradient-to-br from-purple-500/10 to-blue-500/10 border border-purple-500/30 rounded-xl overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full px-4 py-3 flex items-center justify-between hover:bg-white/5 transition-colors"
      >
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-purple-400" />
          <h3 className="text-sm font-semibold text-white">KI-Assistent</h3>
          {recommendations && !loading && (
            <span className="text-xs text-purple-300">Empfehlungen bereit</span>
          )}
        </div>
        {expanded ? (
          <ChevronUp className="w-4 h-4 text-slate-400" />
        ) : (
          <ChevronDown className="w-4 h-4 text-slate-400" />
        )}
      </button>

      {/* Content */}
      {expanded && (
        <div className="px-4 pb-4 space-y-3">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 text-purple-400 animate-spin" />
              <span className="ml-2 text-sm text-slate-400">Analysiere {getUsageTypeLabel(config.usage_type)}...</span>
            </div>
          ) : recommendations ? (
            <>
              {/* Reasoning */}
              <div className="bg-slate-800/50 rounded-lg p-3">
                <p className="text-xs text-slate-300 leading-relaxed">
                  {recommendations.reasoning}
                </p>
              </div>

              {/* Recommendations */}
              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Empfohlene Konfiguration</h4>
                
                {/* Material Empfehlungen */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-slate-800/30 rounded-lg p-2">
                    <div className="text-[10px] text-slate-500 mb-1">Wandmaterial</div>
                    <div className="text-xs font-medium text-white">
                      {getMaterialLabel("wall_material", recommendations.recommendations.wall_material)}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-1 line-clamp-2">
                      {recommendations.explanation.wall_material}
                    </div>
                  </div>

                  <div className="bg-slate-800/30 rounded-lg p-2">
                    <div className="text-[10px] text-slate-500 mb-1">Dämmung</div>
                    <div className="text-xs font-medium text-white">
                      {getMaterialLabel("insulation", recommendations.recommendations.insulation)}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-1 line-clamp-2">
                      {recommendations.explanation.insulation}
                    </div>
                  </div>

                  <div className="bg-slate-800/30 rounded-lg p-2">
                    <div className="text-[10px] text-slate-500 mb-1">Bodenmaterial</div>
                    <div className="text-xs font-medium text-white">
                      {getMaterialLabel("floor_material", recommendations.recommendations.floor_material)}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-1 line-clamp-2">
                      {recommendations.explanation.floor_material}
                    </div>
                  </div>

                  <div className="bg-slate-800/30 rounded-lg p-2">
                    <div className="text-[10px] text-slate-500 mb-1">Dachtyp</div>
                    <div className="text-xs font-medium text-white">
                      {getMaterialLabel("roof_type", recommendations.recommendations.roof_type)}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-1 line-clamp-2">
                      {recommendations.explanation.roof_type}
                    </div>
                  </div>
                </div>

                {/* Technische Ausstattung */}
                <div className="bg-slate-800/30 rounded-lg p-3">
                  <div className="text-[10px] text-slate-500 mb-2">Empfohlene Ausstattung</div>
                  <div className="flex flex-wrap gap-2">
                    {recommendations.recommendations.has_electrics && (
                      <span className="text-[10px] bg-green-500/20 text-green-300 px-2 py-1 rounded-full">Elektrik</span>
                    )}
                    {recommendations.recommendations.has_climate && (
                      <span className="text-[10px] bg-green-500/20 text-green-300 px-2 py-1 rounded-full">Klimaanlage</span>
                    )}
                    {recommendations.recommendations.has_plumbing && (
                      <span className="text-[10px] bg-green-500/20 text-green-300 px-2 py-1 rounded-full">Sanitär</span>
                    )}
                    {recommendations.recommendations.has_fire_protection && (
                      <span className="text-[10px] bg-green-500/20 text-green-300 px-2 py-1 rounded-full">Brandschutz</span>
                    )}
                    {recommendations.recommendations.has_alarm && (
                      <span className="text-[10px] bg-green-500/20 text-green-300 px-2 py-1 rounded-full">Alarmanlage</span>
                    )}
                    {recommendations.recommendations.has_solar && (
                      <span className="text-[10px] bg-green-500/20 text-green-300 px-2 py-1 rounded-full">Solar</span>
                    )}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-2">
                    {recommendations.explanation.technical}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2 pt-2">
                <Button
                  onClick={applyRecommendations}
                  className="flex-1 bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white text-xs h-8"
                >
                  <Check className="w-3.5 h-3.5 mr-1.5" />
                  Empfehlungen übernehmen
                </Button>
                <Button
                  onClick={() => setRecommendations(null)}
                  variant="outline"
                  className="border-slate-600 text-slate-400 hover:text-white hover:bg-slate-800 text-xs h-8"
                >
                  <X className="w-3.5 h-3.5" />
                </Button>
              </div>
            </>
          ) : (
            <div className="text-center py-4">
              <p className="text-xs text-slate-400 mb-3">
                Wähle einen Nutzungstyp, um personalisierte Empfehlungen zu erhalten
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}