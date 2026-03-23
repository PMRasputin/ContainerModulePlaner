import React, { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Euro, TrendingUp } from "lucide-react";

export default function RentalCalculator({ costs }) {
  const [rentPerM2, setRentPerM2] = useState(15);
  const [occupancyRate, setOccupancyRate] = useState(85);
  const [maintenanceCosts, setMaintenanceCosts] = useState(1500);

  const floorArea = 50; // m² - could be passed as prop
  
  const calculations = useMemo(() => {
    const monthlyRentGross = floorArea * rentPerM2;
    const monthlyRentNet = monthlyRentGross * (occupancyRate / 100);
    const yearlyRent = monthlyRentNet * 12;
    const investmentCost = costs?.total || 0;
    
    const paybackMonths = investmentCost / (monthlyRentNet - maintenanceCosts / 12);
    const roi = ((yearlyRent - maintenanceCosts) / investmentCost) * 100;

    return {
      monthlyRent: monthlyRentNet,
      yearlyRent,
      investmentCost,
      roi: Math.max(0, roi),
      paybackMonths: Math.max(0, paybackMonths),
    };
  }, [rentPerM2, occupancyRate, maintenanceCosts, costs?.total]);

  return (
    <div className="space-y-4">
      <Card className="bg-slate-800/50 border-slate-700">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm text-slate-200">Eingabeparameter</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-1.5">
            <Label className="text-xs text-slate-400">Miete pro m² (€)</Label>
            <Input
              type="number"
              value={rentPerM2}
              onChange={(e) => setRentPerM2(Number(e.target.value))}
              className="bg-slate-700 border-slate-600 text-white h-8 text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs text-slate-400">Auslastungsquote (%)</Label>
            <Input
              type="number"
              value={occupancyRate}
              onChange={(e) => setOccupancyRate(Math.min(100, Number(e.target.value)))}
              className="bg-slate-700 border-slate-600 text-white h-8 text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs text-slate-400">Wartungskosten (€/Jahr)</Label>
            <Input
              type="number"
              value={maintenanceCosts}
              onChange={(e) => setMaintenanceCosts(Number(e.target.value))}
              className="bg-slate-700 border-slate-600 text-white h-8 text-sm"
            />
          </div>
        </CardContent>
      </Card>

      <Card className="bg-slate-800/50 border-slate-700">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm text-slate-200">Ergebnisse</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-slate-700/50 rounded-lg p-3">
              <p className="text-[10px] text-slate-400 mb-1">Monatliche Miete</p>
              <p className="font-bold text-amber-400">€ {calculations.monthlyRent.toFixed(0)}</p>
            </div>
            <div className="bg-slate-700/50 rounded-lg p-3">
              <p className="text-[10px] text-slate-400 mb-1">Jährliche Miete</p>
              <p className="font-bold text-amber-400">€ {calculations.yearlyRent.toFixed(0)}</p>
            </div>
            <div className="bg-slate-700/50 rounded-lg p-3">
              <p className="text-[10px] text-slate-400 mb-1">ROI (pro Jahr)</p>
              <p className="font-bold text-green-400">{calculations.roi.toFixed(1)}%</p>
            </div>
            <div className="bg-slate-700/50 rounded-lg p-3">
              <p className="text-[10px] text-slate-400 mb-1">Amortisierung</p>
              <p className="font-bold text-blue-400">{calculations.paybackMonths.toFixed(1)} Monate</p>
            </div>
          </div>
          <div className="bg-slate-700/30 rounded-lg p-3 border border-slate-700">
            <p className="text-[10px] text-slate-400 mb-1">Investitionskosten</p>
            <p className="font-bold text-white">€ {calculations.investmentCost.toFixed(0)}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}