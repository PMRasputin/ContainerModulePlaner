import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Copy, Trash2, Eye, MessageSquare, Calendar, LogIn } from "lucide-react";
import { toast } from "sonner";

export default function ShareList({ shares, onShareDeleted, onRefresh }) {
  const [copying, setCopying] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const copyToClipboard = (token) => {
    const url = `${window.location.origin}/SharedViewer?token=${token}`;
    navigator.clipboard.writeText(url);
    setCopying(token);
    toast.success("Link kopiert!");
    setTimeout(() => setCopying(null), 2000);
  };

  const handleDeleteShare = async (shareId) => {
    if (!window.confirm("Freigabe wirklich löschen?")) return;

    try {
      setDeleting(shareId);
      await base44.entities.ProjectShare.delete(shareId);
      toast.success("Freigabe gelöscht");
      onRefresh?.();
    } catch (error) {
      console.error("Fehler beim Löschen:", error);
      toast.error("Fehler beim Löschen");
    } finally {
      setDeleting(null);
    }
  };

  if (!shares || shares.length === 0) {
    return (
      <div className="text-center py-8 text-slate-400">
        <p className="text-sm">Noch keine Freigaben erstellt</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {shares.map((share) => (
        <Card key={share.id} className="bg-slate-800/50 border-slate-700">
          <CardContent className="pt-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-2">
                  <h3 className="font-semibold text-sm text-slate-200">{share.share_name}</h3>
                  {share.is_active ? (
                    <Badge className="bg-green-500/20 text-green-300 border-green-500/30 text-[10px]">
                      Aktiv
                    </Badge>
                  ) : (
                    <Badge className="bg-slate-600/50 text-slate-400 border-slate-600/50 text-[10px]">
                      Inaktiv
                    </Badge>
                  )}
                </div>

                <div className="space-y-1.5 text-[10px] text-slate-500 mb-3">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-3 h-3" />
                    Erstellt: {new Date(share.created_date).toLocaleDateString("de-DE")}
                  </div>
                  {share.access_count > 0 && (
                    <div className="flex items-center gap-2">
                      <LogIn className="w-3 h-3" />
                      {share.access_count} Zugriff{share.access_count !== 1 ? "e" : ""}
                      {share.last_accessed && ` · Zuletzt: ${new Date(share.last_accessed).toLocaleDateString("de-DE")}`}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 text-[11px]">
                  {share.allow_comments && (
                    <Badge className="bg-blue-500/20 text-blue-300 border-blue-500/30 flex items-center gap-1">
                      <MessageSquare className="w-2.5 h-2.5" />
                      Kommentare
                    </Badge>
                  )}
                </div>
              </div>

              <div className="flex gap-2 shrink-0">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => copyToClipboard(share.share_token)}
                  className="border-slate-600 text-slate-300 hover:bg-slate-700 h-7 text-xs"
                >
                  <Copy className={`w-3 h-3 ${copying === share.share_token ? "text-green-400" : ""}`} />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => window.open(`/SharedViewer?token=${share.share_token}`, "_blank")}
                  className="border-slate-600 text-slate-300 hover:bg-slate-700 h-7 text-xs"
                >
                  <Eye className="w-3 h-3" />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleDeleteShare(share.id)}
                  disabled={deleting === share.id}
                  className="border-slate-600 text-slate-300 hover:bg-red-900/30 hover:text-red-400 h-7 text-xs"
                >
                  <Trash2 className="w-3 h-3" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}