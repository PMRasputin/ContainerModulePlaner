import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TrendingUp, BarChart3, Lightbulb, AlertCircle, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useActiveProject } from "@/lib/ProjectContext";
import { createPageUrl } from "@/utils";

import RentalCalculator from "@/components/analysis/RentalCalculator";
import SaleVsRentalComparison from "@/components/analysis/SaleVsRentalComparison";
import AIRecommendations from "@/components/analysis/AIRecommendations";
import CostAnalysis from "@/components/analysis/CostAnalysis";
import { calculateCosts, DEFAULT_SETTINGS } from "@/components/configurator/costCalculator";

export default function Analysen() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { activeProject } = useActiveProject();
  
  // Priority: URL param > localStorage activeProject
  const projectId = searchParams.get("id") || activeProject?.id;
  
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState(null);
  const [costs, setCosts] = useState(null);

  useEffect(() => {
    if (!projectId) {
      setLoading(false);
      return;
    }

    const loadProject = async () => {
      try {
        const projects = await base44.entities.ContainerProject.filter({ id: projectId });
        if (projects.length > 0) {
          const p = projects[0];
          setProject(p);

          // Extract config
          const projectConfig = {
            container_size: p.container_size,
            custom_length: p.custom_length,
            custom_width: p.custom_width,
            usage_type: p.usage_type,
            doors_count: p.doors_count,
            windows_count: p.windows_count,
            inner_walls_count: p.inner_walls_count,
            wall_material: p.wall_material,
            insulation: p.insulation,
            floor_material: p.floor_material,
            roof_type: p.roof_type,
            exterior_color: p.exterior_color,
            has_electrics: p.has_electrics,
            has_climate: p.has_climate,
            has_plumbing: p.has_plumbing,
            has_fire_protection: p.has_fire_protection,
            has_alarm: p.has_alarm,
            has_solar: p.has_solar,
          };

          setConfig(projectConfig);

          // Calculate costs
          const settings = { ...DEFAULT_SETTINGS };
          const calculatedCosts = calculateCosts(projectConfig, settings);
          setCosts(calculatedCosts);

          toast.success(`Projekt "${p.name}" geladen`);
        }
      } catch (error) {
        console.error("Fehler beim Laden des Projekts:", error);
        toast.error("Fehler beim Laden des Projekts");
      } finally {
        setLoading(false);
      }
    };

    loadProject();
  }, [projectId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-700 border-t-amber-400 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!projectId || !project) {
    return (
      <div className="min-h-screen bg-slate-950 text-white">
        <div className="max-w-[1200px] mx-auto px-4 py-8">
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-amber-400" />
              <h1 className="text-2xl font-bold">Kein Projekt ausgewählt</h1>
            </div>
            <p className="text-slate-400">
              Wähle ein Projekt aus dem Konfigurator, um die Analysen zu nutzen.
            </p>
            <div className="flex gap-3 mt-4">
              <Button
                onClick={() => navigate(createPageUrl("Configurator"))}
                className="bg-amber-500 hover:bg-amber-400 text-slate-900 font-semibold flex items-center gap-2"
              >
                <span>Zum Konfigurator</span>
                <ChevronRight className="w-4 h-4" />
              </Button>
              <Button
                onClick={() => navigate(createPageUrl("Projects"))}
                variant="outline"
                className="border-slate-700 text-slate-400 hover:bg-slate-800"
              >
                Projekte durchsuchen
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-5 sm:py-8">

        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Finanzielle <span className="text-amber-400">Analysen</span>
          </h1>
          <p className="text-slate-500 text-sm mt-2">
            Projekt: <span className="font-semibold text-amber-300">{project.name}</span>
          </p>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="kosten" className="w-full">
          <TabsList className="grid w-full grid-cols-4 bg-slate-900/70 border border-slate-700/50 rounded-lg p-1 h-auto">
            <TabsTrigger
              value="kosten"
              className="flex items-center gap-2 data-[state=active]:bg-amber-400/15 data-[state=active]:text-amber-400 data-[state=active]:border-amber-500/30"
            >
              <BarChart3 className="w-4 h-4" />
              <span className="hidden sm:inline">Kostenanalyse</span>
              <span className="sm:hidden">Kosten</span>
            </TabsTrigger>
            <TabsTrigger
              value="wirtschaftlichkeit"
              className="flex items-center gap-2 data-[state=active]:bg-amber-400/15 data-[state=active]:text-amber-400 data-[state=active]:border-amber-500/30"
            >
              <TrendingUp className="w-4 h-4" />
              <span className="hidden sm:inline">Wirtschaftlichkeit</span>
              <span className="sm:hidden">Wirtschaft</span>
            </TabsTrigger>
            <TabsTrigger
              value="vergleich"
              className="flex items-center gap-2 data-[state=active]:bg-amber-400/15 data-[state=active]:text-amber-400 data-[state=active]:border-amber-500/30"
            >
              <BarChart3 className="w-4 h-4" />
              <span className="hidden sm:inline">Vergleich</span>
              <span className="sm:hidden">Vgl.</span>
            </TabsTrigger>
            <TabsTrigger
              value="empfehlungen"
              className="flex items-center gap-2 data-[state=active]:bg-amber-400/15 data-[state=active]:text-amber-400 data-[state=active]:border-amber-500/30"
            >
              <Lightbulb className="w-4 h-4" />
              <span className="hidden sm:inline">KI-Empfehlungen</span>
              <span className="sm:hidden">KI</span>
            </TabsTrigger>
          </TabsList>

          {/* Kostenanalyse */}
          <TabsContent value="kosten" className="mt-6 space-y-4">
            <div className="bg-slate-900/70 border border-slate-700/50 rounded-2xl p-6">
              <h2 className="text-lg font-semibold mb-6">Detaillierte Kostenanalyse</h2>
              {costs && <CostAnalysis project={project} config={config} costs={costs} />}
            </div>
          </TabsContent>

          {/* Wirtschaftlichkeit */}
           <TabsContent value="wirtschaftlichkeit" className="mt-6 space-y-4">
            <div className="bg-slate-900/70 border border-slate-700/50 rounded-2xl p-6">
              <h2 className="text-lg font-semibold mb-6">Miet- & Renditerechner</h2>
              {costs && <RentalCalculator costs={costs} />}
            </div>
          </TabsContent>

          {/* Vergleich */}
          <TabsContent value="vergleich" className="mt-6 space-y-4">
            <div className="bg-slate-900/70 border border-slate-700/50 rounded-2xl p-6">
              <h2 className="text-lg font-semibold mb-6">Verkauf vs. Vermietung</h2>
              {costs && <SaleVsRentalComparison costs={costs} />}
            </div>
          </TabsContent>

          {/* KI-Empfehlungen */}
          <TabsContent value="empfehlungen" className="mt-6 space-y-4">
            <div className="bg-slate-900/70 border border-slate-700/50 rounded-2xl p-6">
              <h2 className="text-lg font-semibold mb-6">KI-Optimierungsempfehlungen</h2>
              {config && (
                <AIRecommendations config={config} projectName={project.name} />
              )}
            </div>
          </TabsContent>
        </Tabs>

      </div>
    </div>
  );
}