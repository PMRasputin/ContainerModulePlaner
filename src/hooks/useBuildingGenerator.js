import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { generateBuildingFromTemplate } from "@/components/building/buildingTemplates";
import { toast } from "sonner";

/**
 * Hook für automatische Gebäudegenerierung aus Templates
 */
export function useBuildingGenerator(projectId) {
  const queryClient = useQueryClient();

  const generateBuilding = useMutation({
    mutationFn: async (templateId) => {
      const template = generateBuildingFromTemplate(templateId);

      // Erstelle alle Module
      const modulePromises = template.modules.map((moduleData) =>
        base44.entities.BuildingModule.create({
          ...moduleData,
          project_id: projectId,
        })
      );

      const createdModules = await Promise.all(modulePromises);

      // Aktualisiere Gebäude-Meta
      const existingBuilding = await base44.entities.Building.filter({
        project_id: projectId,
      });

      if (existingBuilding.length > 0) {
        // Aktualisiere
        await base44.entities.Building.update(existingBuilding[0].id, {
          module_count: createdModules.length,
          total_length: template.dimensions.length,
          total_width: template.dimensions.width,
          num_levels: template.dimensions.levels,
        });
      } else {
        // Erstelle neu
        await base44.entities.Building.create({
          project_id: projectId,
          module_count: createdModules.length,
          total_length: template.dimensions.length,
          total_width: template.dimensions.width,
          num_levels: template.dimensions.levels,
        });
      }

      return {
        templateName: template.templateName,
        moduleCount: createdModules.length,
      };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["building-modules", projectId] });
      queryClient.invalidateQueries({ queryKey: ["building", projectId] });
      toast.success(`${data.templateName} erzeugt (${data.moduleCount} Module)`);
    },
    onError: () => {
      toast.error("Fehler beim Erzeugen des Gebäudes");
    },
  });

  return { generateBuilding };
}