import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";

/**
 * Zentraler Hook für die Abfrage aller Admin-verwalteten Daten
 * Materialien, Farben, Spezifikationen, Presets und Einstellungen
 */
export function useAdminData() {
  const { data: materials = [], isLoading: loadingMaterials } = useQuery({
    queryKey: ["admin-materials"],
    queryFn: () => base44.entities.Material.list(),
    staleTime: 5 * 60 * 1000, // 5 min
  });

  const { data: colors = [], isLoading: loadingColors } = useQuery({
    queryKey: ["admin-colors"],
    queryFn: () => base44.entities.ColorOption.list(),
    staleTime: 5 * 60 * 1000,
  });

  const { data: specs = [], isLoading: loadingSpecs } = useQuery({
    queryKey: ["admin-specs"],
    queryFn: () => base44.entities.TechnicalSpec.list(),
    staleTime: 5 * 60 * 1000,
  });

  const { data: presets = [], isLoading: loadingPresets } = useQuery({
    queryKey: ["admin-presets"],
    queryFn: () => base44.entities.MaterialPreset.list(),
    staleTime: 5 * 60 * 1000,
  });

  const { data: settings = [], isLoading: loadingSettings } = useQuery({
    queryKey: ["admin-settings"],
    queryFn: () => base44.entities.AdminSettings.list(),
    staleTime: 5 * 60 * 1000,
  });

  // Utility: Get color by RAL code
  const getColorByRal = (ralCode) => colors.find((c) => c.ral_code === ralCode);

  // Utility: Get materials by category
  const getMaterialsByCategory = (category) => materials.filter((m) => m.category === category && m.is_active);

  // Utility: Get spec by key
  const getSpecByKey = (key) => specs.find((s) => s.spec_key === key);

  // Utility: Get preset by name
  const getPresetByName = (name) => presets.find((p) => p.preset_name === name && p.is_active);

  // Utility: Get all settings as map
  const settingsMap = Object.fromEntries(settings.map((s) => [s.key, s.value]));

  return {
    materials: materials.filter((m) => m.is_active),
    colors: colors.filter((c) => c.is_active),
    specs: specs.filter((s) => s.is_active),
    presets: presets.filter((p) => p.is_active),
    settings: settingsMap,
    
    isLoading: loadingMaterials || loadingColors || loadingSpecs || loadingPresets || loadingSettings,
    
    getColorByRal,
    getMaterialsByCategory,
    getSpecByKey,
    getPresetByName,
  };
}