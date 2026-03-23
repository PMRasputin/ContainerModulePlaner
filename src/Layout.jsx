import React, { useState } from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Box, FolderOpen, ArrowLeftRight, Menu, X, LayoutDashboard, Settings, Download, Layers, Package, TrendingUp, Users } from "lucide-react";

const NAV_ITEMS = [
  { name: "Dashboard",     label: "Dashboard",   icon: LayoutDashboard },
  { name: "Configurator",  label: "Konfigurator", icon: Box },
  { name: "ModuleCombinations", label: "Modulkombinationen", icon: Layers },
  { name: "Projects",      label: "Projekte",     icon: FolderOpen },
  { name: "Analysen",      label: "Analysen",     icon: TrendingUp },
  { name: "Collab",        label: "Live-Kollabo", icon: Users },
  { name: "Compare",       label: "Vergleich",    icon: ArrowLeftRight },
  { name: "Export",        label: "Export",       icon: Download },
  { name: "Admin",         label: "Admin",        icon: Settings },
];

export default function Layout({ children, currentPageName }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-950">
      <nav className="sticky top-0 z-50 bg-slate-950/90 backdrop-blur-md border-b border-slate-800/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-14">
            {/* Logo */}
            <Link to={createPageUrl("Dashboard")} className="flex items-center gap-2.5 shrink-0">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center">
                <Box className="w-4 h-4 text-slate-900" />
              </div>
              <span className="font-bold text-white tracking-tight text-sm sm:text-base">
                Container<span className="text-amber-400">Plan</span>
              </span>
            </Link>

            {/* Desktop Nav */}
            <div className="hidden md:flex items-center gap-0.5">
              {NAV_ITEMS.map((item) => {
                const active = currentPageName === item.name;
                return (
                  <Link
                    key={item.name}
                    to={createPageUrl(item.name)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                      active ? "bg-amber-400/15 text-amber-400" : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
                    }`}
                  >
                    <item.icon className="w-3.5 h-3.5" />
                    {item.label}
                  </Link>
                );
              })}
            </div>

            {/* Mobile toggle */}
            <button className="md:hidden text-slate-400 hover:text-white p-1.5" onClick={() => setMobileOpen(!mobileOpen)}>
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

          {mobileOpen && (
            <div className="md:hidden pb-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const active = currentPageName === item.name;
                return (
                  <Link key={item.name} to={createPageUrl(item.name)} onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                      active ? "bg-amber-400/15 text-amber-400" : "text-slate-400 hover:text-white hover:bg-slate-800/50"
                    }`}
                  >
                    <item.icon className="w-4 h-4" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </nav>
      <main>{children}</main>
    </div>
  );
}