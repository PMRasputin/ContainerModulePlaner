import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Plus, FolderOpen, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { toast } from "sonner";
import ProjectCard from "@/components/projects/ProjectCard";
import ContainerPreview from "@/components/configurator/ContainerPreview";
import CostBreakdown from "@/components/configurator/CostBreakdown";
import MaintenanceDashboard from "@/components/projects/MaintenanceDashboard";

export default function Projects() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState(null);

  const { data: projects = [], isLoading } = useQuery({
    queryKey: ["projects"],
    queryFn: () => base44.entities.ContainerProject.list("-created_date"),
  });

  const deleteMutation = useMutation({
    mutationFn: (project) => base44.entities.ContainerProject.delete(project.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      setSelected(null);
      toast.success("Projekt gelöscht");
    },
  });

  const duplicateMutation = useMutation({
    mutationFn: (project) => {
      const { id, created_date, updated_date, created_by, ...data } = project;
      return base44.entities.ContainerProject.create({ ...data, name: `${data.name} (Kopie)` });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      toast.success("Projekt dupliziert");
    },
  });

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Meine <span className="text-amber-400">Projekte</span>
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              {projects.length} gespeicherte Konfigurationen
            </p>
          </div>
          <Button
            onClick={() => navigate(createPageUrl("Configurator"))}
            className="bg-amber-500 hover:bg-amber-600 text-slate-900 font-semibold"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            Neues Projekt
          </Button>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-6 h-6 animate-spin text-amber-400" />
          </div>
        ) : projects.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-16 h-16 rounded-2xl bg-slate-800 flex items-center justify-center mb-4">
              <FolderOpen className="w-8 h-8 text-slate-500" />
            </div>
            <p className="text-slate-400 mb-4">Noch keine Projekte gespeichert</p>
            <Button
              onClick={() => navigate(createPageUrl("Configurator"))}
              className="bg-amber-500 hover:bg-amber-600 text-slate-900 font-semibold"
            >
              Erstes Projekt erstellen
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 space-y-3 max-h-[calc(100vh-180px)] overflow-y-auto pr-1">
              {projects.map((p) => (
                <div key={p.id} onClick={() => setSelected(p)} onDoubleClick={() => navigate(`${createPageUrl("Configurator")}?id=${p.id}`)} className="cursor-pointer">
                  <ProjectCard
                    project={p}
                    selected={selected?.id === p.id}
                    onSelect={setSelected}
                    onDelete={(p) => deleteMutation.mutate(p)}
                    onDuplicate={(p) => duplicateMutation.mutate(p)}
                  />
                </div>
              ))}
            </div>

            <div className="lg:col-span-7 space-y-6">
              {selected ? (
                <>
                    <div className="space-y-4">
                      <Button onClick={() => navigate(`${createPageUrl("Configurator")}?id=${selected.id}`)}
                        className="w-full bg-amber-500 hover:bg-amber-400 text-slate-900 font-semibold">
                        Öffnen im Konfigurator
                      </Button>
                    </div>
                    <ContainerPreview config={selected} />
                    <CostBreakdown
                     costs={{
                       material: selected.material_cost || 0,
                       labor: selected.labor_cost || 0,
                       transport: selected.transport_cost || 0,
                       reserve: selected.reserve_cost || 0,
                       total: selected.total_cost || 0,
                     }}
                    />
                    <MaintenanceDashboard project={selected} />
                  </>
                ) : (
                  <div className="flex items-center justify-center h-64 bg-slate-900/50 rounded-2xl border border-slate-700/50">
                    <p className="text-slate-500 text-sm">Projekt auswählen für Vorschau · Doppelklick zum Bearbeiten</p>
                  </div>
                )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}