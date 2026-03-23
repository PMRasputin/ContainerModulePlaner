import React from "react";
import { Button } from "@/components/ui/button";
import { Plus, Copy, Zap } from "lucide-react";
import { BUILDING_TEMPLATES, TEMPLATE_TIPS } from "./buildingTemplates";

export default function TemplateSelector({ onSelectTemplate, isLoading }) {
  const templates = Object.values(BUILDING_TEMPLATES);

  return (
    <div className="bg-slate-900/70 rounded-xl border border-slate-700/50 p-4">
      <h3 className="text-sm font-semibold text-amber-400 uppercase tracking-wider mb-3 flex items-center gap-2">
        <Zap className="w-4 h-4" />
        Standardgebäude
      </h3>

      <div className="space-y-2">
        {templates.map((template) => (
          <button
            key={template.id}
            onClick={() => onSelectTemplate(template.id)}
            disabled={isLoading}
            className="w-full text-left p-3 rounded-lg border border-slate-700/50 hover:border-amber-500/50 bg-slate-800/40 hover:bg-slate-800/80 transition-all disabled:opacity-50"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-200">{template.name}</p>
                <p className="text-xs text-slate-500 mt-0.5">{template.description}</p>
                <p className="text-[10px] text-amber-400/70 mt-1">
                  {TEMPLATE_TIPS[template.id]}
                </p>
              </div>
              <Copy className="w-4 h-4 text-slate-600 flex-shrink-0" />
            </div>
          </button>
        ))}
      </div>

      <p className="text-xs text-slate-500 mt-3 pt-3 border-t border-slate-700/50">
        💡 Tipp: Templates erzeugen sinnvolle Modul-Anordnungen. Sie können danach noch bearbeitet werden.
      </p>
    </div>
  );
}