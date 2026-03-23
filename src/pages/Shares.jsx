import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useSearchParams } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link as LinkIcon, AlertCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";

import ShareLinkGenerator from "@/components/share/ShareLinkGenerator";
import ShareList from "@/components/share/ShareList";

export default function Shares() {
  const [searchParams] = useSearchParams();
  const projectId = searchParams.get("id");

  const [project, setProject] = useState(null);
  const [shares, setShares] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!projectId) {
      setLoading(false);
      return;
    }

    const loadProjectAndShares = async () => {
      try {
        // Load project
        const projects = await base44.entities.ContainerProject.filter({ id: projectId });
        if (projects.length > 0) {
          setProject(projects[0]);
        }

        // Load shares
        const projectShares = await base44.entities.ProjectShare.filter({ project_id: projectId });
        setShares(projectShares);
      } catch (error) {
        console.error("Fehler beim Laden:", error);
        toast.error("Fehler beim Laden der Daten");
      } finally {
        setLoading(false);
      }
    };

    loadProjectAndShares();
  }, [projectId]);

  const handleShareCreated = (newShare) => {
    setShares([newShare, ...shares]);
  };

  const handleRefresh = async () => {
    if (!projectId) return;

    try {
      setRefreshing(true);
      const projectShares = await base44.entities.ProjectShare.filter({ project_id: projectId });
      setShares(projectShares);
    } catch (error) {
      console.error("Fehler beim Aktualisieren:", error);
      toast.error("Fehler beim Aktualisieren");
    } finally {
      setRefreshing(false);
    }
  };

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
        <div className="max-w-[1000px] mx-auto px-4 py-8">
          <div className="flex items-center gap-3 mb-6">
            <AlertCircle className="w-5 h-5 text-amber-400" />
            <h1 className="text-2xl font-bold">Keine Projekt-ID</h1>
          </div>
          <p className="text-slate-400">
            Öffne ein Projekt aus dem Konfigurator, um Freigaben zu verwalten.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <div className="max-w-[1000px] mx-auto px-4 sm:px-6 py-5 sm:py-8">

        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-2">
            <LinkIcon className="w-6 h-6 text-amber-400" />
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Projekt <span className="text-amber-400">Freigaben</span>
            </h1>
          </div>
          <p className="text-slate-500 text-sm">
            Projekt: <span className="font-semibold text-amber-300">{project.name}</span>
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Left: Create Share */}
          <div className="lg:col-span-1">
            <ShareLinkGenerator
              projectId={projectId}
              projectName={project.name}
              onShareCreated={handleShareCreated}
            />
          </div>

          {/* Right: Share List */}
          <div className="lg:col-span-2">
            <Card className="bg-slate-800/50 border-slate-700">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-base">Aktive Freigaben ({shares.length})</CardTitle>
                {refreshing && <Loader2 className="w-4 h-4 text-amber-400 animate-spin" />}
              </CardHeader>
              <CardContent>
                <ShareList
                  shares={shares}
                  onShareDeleted={() => handleRefresh()}
                  onRefresh={handleRefresh}
                />
              </CardContent>
            </Card>
          </div>

        </div>

        {/* Info Box */}
        <div className="mt-6 bg-blue-900/20 border border-blue-700/50 rounded-lg p-4">
          <p className="text-xs text-blue-300 leading-relaxed">
            <strong>Hinweis:</strong> Freigegebene Projekte können von Dritten über einen Link angesehen werden.
            Mit der Kommentar-Funktion können Betrachter Feedback geben, ohne das Projekt bearbeiten zu können.
            Sie können Freigaben jederzeit deaktivieren oder löschen.
          </p>
        </div>

      </div>
    </div>
  );
}