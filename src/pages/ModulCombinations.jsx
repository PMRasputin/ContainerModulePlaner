import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useActiveProject } from "@/lib/ProjectContext";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { ChevronRight, Briefcase, GraduationCap, Home, Droplets, Shield, Hammer, Cpu } from "lucide-react";
import ModuleCombinationSelector from "@/components/building/ModuleCombinationSelector";
import { MODULE_COMBINATIONS } from "@/components/building/moduleCombinations";
import { generateInitialElements, generateModuleObjects, calculateFloorArea, calculateLevels } from "@/utils/combinationProjectGenerator";

const CATEGORIES = [
  { id: "buero", label: "Büro & Verwaltung", icon: Briefcase, color: "from-blue-500 to-blue-600" },
  { id: "schule", label: "Schule", icon: GraduationCap, color: "from-purple-500 to-purple-600" },
  { id: "unterkunft", label: "Unterkunft", icon: Home, color: "from-green-500 to-green-600" },
  { id: "sanitaer", label: "Sanitär", icon: Droplets, color: "from-cyan-500 to-cyan-600" },
  { id: "militaer", label: "Militär / Einsatz", icon: Shield, color: "from-red-500 to-red-600" },
  { id: "baustelle", label: "Baustelle", icon: Hammer, color: "from-orange-500 to-orange-600" },
  { id: "technik", label: "Technik / Sondermodule", icon: Cpu, color: "from-slate-500 to-slate-600" },
];

export default function ModulCombinations() {
  const navigate = useNavigate();
  const { loadCombination } = useActiveProject();
  const [activeCategory, setActiveCategory] = useState("buero");
  const [selectedCombination, setSelectedCombination] = useState(null);
  const [loading, setLoading] = useState(false);

  const currentCategory = CATEGORIES.find((c) => c.id === activeCategory);
  const Icon = currentCategory?.icon;

  // Create real project with actual modules, doors, windows, and layout
  const createProjectFromCombination = async (combinationData) => {
    // 1. Get full combination data
    const fullCombo = MODULE_COMBINATIONS[combinationData.id] || combinationData;

    // 2. Generate module objects with correct grid positions
    const moduleObjects = generateModuleObjects(combinationData);
    
    // 3. Generate initial doors and windows
    const { doors, windows } = generateInitialElements(fullCombo);

    // 4. Calculate metadata
    const floorArea = calculateFloorArea(moduleObjects);
    const levels = calculateLevels(moduleObjects);

    // 5. Create ContainerProject with all configuration
    const newProject = await base44.entities.ContainerProject.create({
      name: `${fullCombo.name} - ${new Date().toLocaleDateString("de-DE")}`,
      customer_name: "",
      customer_email: "",
      usage_type: fullCombo.category === "Büro & Verwaltung" ? "buero" : "wohnen",
      container_size: "20ft",
      doors_count: fullCombo.doors_windows?.doors || 1,
      windows_count: fullCombo.doors_windows?.windows || 2,
      inner_walls_count: 0,
      wall_material: "standard_stahl",
      insulation: "keine",
      floor_material: "standard_sperrholz",
      roof_type: "standard_flachdach",
      exterior_color: "RAL 7001",
      has_electrics: false,
      has_climate: false,
      has_plumbing: false,
      has_fire_protection: false,
      has_alarm: false,
      has_solar: false,
      status: "entwurf",
      notes: `Erstellt aus Modulkombination: ${fullCombo.name}`,
      // Serialize modules and elements for persistence
      modules_json: JSON.stringify(moduleObjects),
      elements_json: JSON.stringify([...doors, ...windows]),
    });

    // 6. Build activeProject data for immediate loading
    const projectData = {
      id: newProject.id,
      name: newProject.name,
      combinationName: fullCombo.name,
      modules: moduleObjects,
      elements: [...doors, ...windows],
      modules_json: JSON.stringify(moduleObjects),
      elements_json: JSON.stringify([...doors, ...windows]),
      container_size: "20ft",
      doors_count: fullCombo.doors_windows?.doors || 1,
      windows_count: fullCombo.doors_windows?.windows || 2,
      wall_material: "standard_stahl",
      insulation: "keine",
      floor_material: "standard_sperrholz",
      roof_type: "standard_flachdach",
      exterior_color: "RAL 7001",
      usage_type: fullCombo.category === "Büro & Verwaltung" ? "buero" : "wohnen",
      status: "entwurf",
    };

    return projectData;
  };

  // Single handler: create project with real data and open in configurator
  const handleSelect = async (combinationData) => {
    try {
      setLoading(true);
      const projectData = await createProjectFromCombination(combinationData);
      
      // Set as active project using loadCombination for full state replacement
      loadCombination(projectData);
      
      toast.success(`"${combinationData.name}" erstellt – öffne Konfigurator`);
      
      // Navigate to configurator - will load from active project context
      navigate("/Configurator");
    } catch (error) {
      console.error("Fehler beim Erstellen des Projekts:", error);
      toast.error(error.message || "Fehler beim Erstellen des Projekts");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Header */}
        <div className="mb-12">
          <h1 className="text-4xl font-bold tracking-tight mb-3">
            Modulkombinationen
          </h1>
          <p className="text-slate-400 text-lg">
            Wählen Sie eine vordefinierte Kombination als Startpunkt aus
          </p>
        </div>

        {/* Categories Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-12">
          {CATEGORIES.map((cat) => {
            const CatIcon = cat.icon;
            const isActive = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => {
                  setActiveCategory(cat.id);
                  setSelectedCombination(null);
                }}
                className={`p-5 rounded-2xl border-2 transition-all text-left ${
                  isActive
                    ? "border-amber-400/60 bg-gradient-to-br from-slate-800 to-slate-900 shadow-lg shadow-amber-400/10"
                    : "border-slate-700/50 bg-slate-900/50 hover:border-slate-600 hover:bg-slate-800/50"
                }`}
              >
                <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${cat.color} mb-3 flex items-center justify-center`}>
                  <CatIcon className="w-5 h-5 text-white" />
                </div>
                <h3 className="text-sm font-semibold">{cat.label}</h3>
                {isActive && (
                  <div className="mt-2 text-xs text-amber-400 font-medium flex items-center gap-1">
                    Ausgewählt <ChevronRight className="w-3 h-3" />
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Combinations Display */}
        {currentCategory && (
          <div className="bg-slate-900/70 border border-slate-700/50 rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-700/50 bg-slate-900/50">
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${currentCategory.color} flex items-center justify-center`}>
                  <Icon className="w-4 h-4 text-white" />
                </div>
                <h2 className="text-lg font-semibold">{currentCategory.label}</h2>
              </div>
            </div>
            <div className="p-6">
              <ModuleCombinationSelector
                onSelect={handleSelect}
                isLoading={loading}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}