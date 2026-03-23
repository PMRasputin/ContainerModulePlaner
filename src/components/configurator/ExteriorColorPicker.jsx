import React, { useState } from "react";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Paintbrush, ChevronDown, ChevronUp } from "lucide-react";
import { RAL_COLORS, COATING_TYPES, getRalColor, getCoatingType } from "./ralColors";

const GROUPS = ["Neutral", "Blau", "Grün", "Rot", "Braun", "Gelb", "Orange"];

export default function ExteriorColorPicker({ config, onChange }) {
  const [open, setOpen] = useState(false);

  const currentColor   = getRalColor(config.exterior_color);
  const currentCoating = getCoatingType(config.coating_type);

  const update = (key, val) => onChange({ ...config, [key]: val });

  return (
    <div className="space-y-3">
      {/* Color swatch grid trigger */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-2">
          <Paintbrush className="w-4 h-4 text-slate-400" />
          <Label className="text-sm text-slate-300">Außenfarbe (RAL)</Label>
        </div>

        {/* Selected color display */}
        <button
          onClick={() => setOpen((v) => !v)}
          className="w-full flex items-center gap-3 px-3 py-2.5 bg-slate-800/80 border border-slate-600/50 rounded-lg hover:border-amber-500/40 transition-colors"
        >
          <span
            className="w-6 h-6 rounded-full border-2 border-slate-600 flex-shrink-0"
            style={{ background: currentColor.hex }}
          />
          <span className="flex-1 text-left text-sm text-slate-200 truncate">{currentColor.label}</span>
          {open ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
        </button>

        {/* Color palette */}
        {open && (
          <div className="bg-slate-800/90 border border-slate-600/50 rounded-xl p-3 space-y-3">
            {GROUPS.map((group) => {
              const cols = RAL_COLORS.filter((c) => c.group === group);
              if (!cols.length) return null;
              return (
                <div key={group}>
                  <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-1.5">{group}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {cols.map((c) => (
                      <button
                        key={c.key}
                        title={c.label}
                        onClick={() => { update("exterior_color", c.key); setOpen(false); }}
                        className={`w-8 h-8 rounded-lg border-2 transition-all hover:scale-110 ${
                          config.exterior_color === c.key
                            ? "border-amber-400 scale-110 ring-2 ring-amber-400/40"
                            : "border-slate-600/50 hover:border-slate-400"
                        }`}
                        style={{ background: c.hex }}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Coating type */}
      <div className="space-y-1.5">
        <Label className="text-xs text-slate-400 ml-6">Oberflächenbeschichtung</Label>
        <div className="ml-6">
          <Select value={config.coating_type || "standard_pulver"} onValueChange={(v) => update("coating_type", v)}>
            <SelectTrigger className="bg-slate-800/80 border-slate-600/50 text-slate-200 focus:ring-amber-400/30 h-10">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-slate-800 border-slate-600">
              {COATING_TYPES.map((ct) => (
                <SelectItem key={ct.key} value={ct.key} className="text-slate-200 focus:bg-amber-400/20">
                  <div>
                    <span className="block text-sm">{ct.label}</span>
                    <span className="block text-xs text-slate-500">{ct.description}{ct.price_surcharge > 0 ? ` · +${ct.price_surcharge.toLocaleString("de-DE")} €` : ""}</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {currentCoating.price_surcharge > 0 && (
          <div className="ml-6 flex gap-3 text-xs text-slate-500 bg-slate-800/50 rounded px-2 py-1.5">
            <span>Aufpreis: <span className="text-amber-400 font-mono">+{currentCoating.price_surcharge.toLocaleString("de-DE")} €</span></span>
          </div>
        )}
      </div>
    </div>
  );
}