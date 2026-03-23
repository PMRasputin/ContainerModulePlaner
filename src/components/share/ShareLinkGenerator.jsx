import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Copy, Plus, Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function ShareLinkGenerator({ projectId, projectName, onShareCreated }) {
  const [shareName, setShareName] = useState("");
  const [allowComments, setAllowComments] = useState(true);
  const [loading, setLoading] = useState(false);

  const generateShareToken = () => {
    return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  };

  const handleCreateShare = async () => {
    if (!shareName.trim()) {
      toast.error("Bitte einen Namen für die Freigabe eingeben");
      return;
    }

    try {
      setLoading(true);
      const shareToken = generateShareToken();
      const shareData = {
        project_id: projectId,
        share_token: shareToken,
        share_name: shareName.trim(),
        allow_comments: allowComments,
        is_active: true,
      };

      const newShare = await base44.entities.ProjectShare.create(shareData);
      setShareName("");
      toast.success("Freigabe erstellt!");
      onShareCreated?.(newShare);
    } catch (error) {
      console.error("Fehler beim Erstellen der Freigabe:", error);
      toast.error("Fehler beim Erstellen der Freigabe");
    } finally {
      setLoading(false);
    }
  };

  const shareUrl = `${window.location.origin}/SharedViewer?token=`;

  return (
    <Card className="bg-slate-800/50 border-slate-700">
      <CardHeader>
        <CardTitle className="text-sm">Neue Freigabe erstellen</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-1.5">
          <Label className="text-xs text-slate-400">Name der Freigabe</Label>
          <Input
            value={shareName}
            onChange={(e) => setShareName(e.target.value)}
            placeholder="z.B. Kundenpräsentation, Genehmigung"
            className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-500 h-8 text-sm"
          />
        </div>

        <div className="flex items-center justify-between">
          <Label htmlFor="comments" className="text-xs text-slate-400">
            Kommentare erlauben
          </Label>
          <Switch
            id="comments"
            checked={allowComments}
            onCheckedChange={setAllowComments}
          />
        </div>

        <Button
          onClick={handleCreateShare}
          disabled={loading || !shareName.trim()}
          className="w-full bg-amber-500 hover:bg-amber-400 text-slate-900 font-semibold h-8 text-xs"
        >
          {loading ? (
            <>
              <Loader2 className="w-3 h-3 mr-2 animate-spin" />
              Wird erstellt...
            </>
          ) : (
            <>
              <Plus className="w-3 h-3 mr-2" />
              Freigabe erstellen
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}