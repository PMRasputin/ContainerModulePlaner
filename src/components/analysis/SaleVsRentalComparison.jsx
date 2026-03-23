import React, { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";

export default function SaleVsRentalComparison({ costs }) {
  const [salePrice, setSalePrice] = useState(150000);
  const [monthlyRent, setMonthlyRent] = useState(1200);
  const [yearsToCompare, setYearsToCompare] = useState(10);

  const investmentCost = costs?.total || 100000;

  const comparisonData = useMemo(() => {
    const data = [];
    for (let year = 0; year <= yearsToCompare; year++) {
      const saleProfit = salePrice - investmentCost;
      const rentalIncome = (monthlyRent * 12 * year) - investmentCost;
      
      data.push({
        year,
        "Verkauf": saleProfit,
        "Vermietung": rentalIncome,
      });
    }
    return data;
  }, [salePrice, monthlyRent, yearsToCompare, investmentCost]);

  const breakEvenYear = useMemo(() => {
    for (let year = 1; year <= yearsToCompare; year++) {
      const rentalIncome = (monthlyRent * 12 * year) - investmentCost;
      if (rentalIncome >= (salePrice - investmentCost)) {
        return year;
      }
    }
    return null;
  }, [salePrice, monthlyRent, yearsToCompare, investmentCost]);

  const finalRentalProfit = (monthlyRent * 12 * yearsToCompare) - investmentCost;
  const saleProfit = salePrice - investmentCost;

  return (
    <div className="space-y-4">
      <Card className="bg-slate-800/50 border-slate-700">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm text-slate-200">Parameter</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-400">Verkaufspreis (€)</Label>
              <Input
                type="number"
                value={salePrice}
                onChange={(e) => setSalePrice(Number(e.target.value))}
                className="bg-slate-700 border-slate-600 text-white h-8 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-400">Monatliche Miete (€)</Label>
              <Input
                type="number"
                value={monthlyRent}
                onChange={(e) => setMonthlyRent(Number(e.target.value))}
                className="bg-slate-700 border-slate-600 text-white h-8 text-sm"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs text-slate-400">Vergleichszeitraum (Jahre)</Label>
            <Input
              type="number"
              value={yearsToCompare}
              onChange={(e) => setYearsToCompare(Number(e.target.value))}
              className="bg-slate-700 border-slate-600 text-white h-8 text-sm"
            />
          </div>
        </CardContent>
      </Card>

      <Card className="bg-slate-800/50 border-slate-700">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm text-slate-200">Vergleich</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={comparisonData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
              <XAxis dataKey="year" stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" />
              <Tooltip
                contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #475569" }}
                labelStyle={{ color: "#e2e8f0" }}
                formatter={(value) => `€ ${value.toFixed(0)}`}
              />
              <Legend />
              <Line type="monotone" dataKey="Verkauf" stroke="#f59e0b" strokeWidth={2} />
              <Line type="monotone" dataKey="Vermietung" stroke="#10b981" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="bg-slate-800/50 border-slate-700">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm text-slate-200">Kennzahlen</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-slate-700/50 rounded-lg p-3">
              <p className="text-[10px] text-slate-400 mb-1">Gewinn Verkauf</p>
              <p className="font-bold text-amber-400">€ {saleProfit.toFixed(0)}</p>
            </div>
            <div className="bg-slate-700/50 rounded-lg p-3">
              <p className="text-[10px] text-slate-400 mb-1">Gewinn Vermietung ({yearsToCompare}a)</p>
              <p className="font-bold text-green-400">€ {finalRentalProfit.toFixed(0)}</p>
            </div>
          </div>
          {breakEvenYear && (
            <div className="bg-blue-900/30 border border-blue-700/50 rounded-lg p-3">
              <p className="text-xs text-blue-300">
                Break-Even bei Vermietung: <span className="font-bold">{breakEvenYear} Jahr{breakEvenYear !== 1 ? "e" : ""}</span>
              </p>
            </div>
          )}
          <div className="text-[10px] text-slate-400 p-2 bg-slate-700/20 rounded">
            <p>Nach {yearsToCompare} Jahren ist Vermietung {finalRentalProfit > saleProfit ? "vorteilhafter" : "weniger vorteilhaft"}.</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}