import { useMemo } from "react";

/**
 * Hook für intelligente Energie- und Kostenoptimierungsvorschläge
 * Analysiert Konfiguration und generiert konkrete Verbesserungsvorschläge
 */
export function useSmartOptimizations(config, costs, settings = {}) {
  const optimizations = useMemo(() => {
    if (!config || !costs) return [];
    
    const suggestions = [];
    const hourlyRate = settings.hourly_rate || 55;

    // ─── MATERIAL-OPTIMIERUNGEN ───────────────────────────────────────
    
    // 1. Dämmung verbessern
    if (config.insulation === "keine") {
      suggestions.push({
        id: "insulation_standard",
        category: "Energieeffizienz",
        priority: "high",
        title: "Standard-Dämmung hinzufügen",
        description: "Verbessert Energieeffizienz und Komfort erheblich",
        impact: {
          energy: "Reduktion: ~40%",
          cost: "+€8.000",
          saving: "€3.000-5.000/Jahr (Betrieb)"
        },
        action: () => ({ ...config, insulation: "standard_mineralwolle" }),
        badge: "Komfort"
      });
    } else if (config.insulation === "standard_mineralwolle") {
      suggestions.push({
        id: "insulation_premium",
        category: "Energieeffizienz",
        priority: "medium",
        title: "Premium-Dämmung upgraden",
        description: "Noch bessere Isolierung mit PU-Schaum",
        impact: {
          energy: "Reduktion: ~50%",
          cost: "+€12.000",
          saving: "€4.000-6.000/Jahr (Betrieb)"
        },
        action: () => ({ ...config, insulation: "premium_pu_schaum" }),
        badge: "Premium"
      });
    }

    // 2. Bodenbelag optimieren
    if (config.floor_material === "standard_sperrholz") {
      suggestions.push({
        id: "floor_epoxy",
        category: "Haltbarkeit",
        priority: "medium",
        title: "Epoxidharz-Boden für höhere Belastung",
        description: "Langlebiger, leichter zu reinigen, bessere Chemikalienresistenz",
        impact: {
          energy: "Minimal",
          cost: "+€4.000",
          saving: "€2.000-3.000 (längere Nutzung)"
        },
        action: () => ({ ...config, floor_material: "epoxidharz" }),
        badge: "Langlebig"
      });
    }

    // 3. Dachtyp optimieren
    if (config.roof_type === "standard_flachdach") {
      suggestions.push({
        id: "roof_green",
        category: "Nachhaltigkeit",
        priority: "low",
        title: "Dachbegrünung für bessere Isolierung",
        description: "Zusätzliche Wärmeisolierung und Regenwasserhandling",
        impact: {
          energy: "Reduktion: ~15%",
          cost: "+€6.000",
          saving: "€1.500-2.000/Jahr (Betrieb)"
        },
        action: () => ({ ...config, roof_type: "begruenung" }),
        badge: "Grün"
      });
    }

    // ─── FENSTER & TÜREN OPTIMIERUNGEN ───────────────────────────────
    
    // 4. Fenster reduzieren für Kostensparnis
    if (config.windows_count > 6 && costs.material > 30000) {
      suggestions.push({
        id: "reduce_windows_cost",
        category: "Kosteneffizienz",
        priority: "low",
        title: "Fensteranzahl reduzieren",
        description: `Reduziere auf 4-6 Fenster. Spart Material und Kosten.`,
        impact: {
          energy: "Minimal negativ (~5%)",
          cost: "-€3.000",
          saving: "€3.000 (Anschaffung)"
        },
        action: () => ({ ...config, windows_count: 4 }),
        badge: "Sparen"
      });
    }

    // ─── KLIMA & ELEKTRIK OPTIMIERUNGEN ──────────────────────────────
    
    // 5. Klimatisierung für Langzeitnutzung
    if (!config.has_climate && config.usage_type === "buero") {
      suggestions.push({
        id: "add_climate",
        category: "Komfort",
        priority: "medium",
        title: "Klimaanlage für Büro",
        description: "Verbessert Arbeitsumgebung, wichtig für Büros",
        impact: {
          energy: "Zunahme: +30%",
          cost: "+€5.000",
          saving: "Bessere Produktivität"
        },
        action: () => ({ ...config, has_climate: true }),
        badge: "Komfort"
      });
    }

    // 6. Solaranlage für nachhaltige Energieversorgung
    if (!config.has_solar && costs.total > 50000) {
      const solarCost = costs.total * 0.12; // 12% des Projektkostes
      suggestions.push({
        id: "add_solar",
        category: "Nachhaltigkeit",
        priority: "medium",
        title: "Solaranlage auf dem Dach",
        description: "Reduziert Stromkosten, amortisiert sich in 8-10 Jahren",
        impact: {
          energy: "Reduktion: ~30% Stromverbrauch",
          cost: `+€${Math.round(solarCost).toLocaleString('de-DE')}`,
          saving: "€2.000-3.000/Jahr (Strom)"
        },
        action: () => ({ ...config, has_solar: true }),
        badge: "Grün"
      });
    }

    // ─── INNENWÄNDE OPTIMIERUNG ──────────────────────────────────────
    
    // 7. Fewer walls for open spaces
    if (config.inner_walls_count > 4 && config.usage_type === "buero") {
      suggestions.push({
        id: "reduce_walls_open_space",
        category: "Layout",
        priority: "low",
        title: "Offene Raumaufteilung",
        description: "Weniger Innenwände für flexiblere Arbeitsplatzgestaltung",
        impact: {
          energy: "Reduktion: ~10% (bessere Lüftung)",
          cost: "-€2.000",
          saving: "€2.000 (Bau) + Flexibilität"
        },
        action: () => ({ ...config, inner_walls_count: 2 }),
        badge: "Flexibel"
      });
    }

    // ─── MATERIALWAHL OPTIMIERUNGEN ──────────────────────────────────
    
    // 8. Wandmaterial Upgrade
    if (config.wall_material === "standard_stahl") {
      suggestions.push({
        id: "wall_sandwich",
        category: "Energieeffizienz",
        priority: "medium",
        title: "Sandwich-Paneele für bessere Isolierung",
        description: "Bessere Wärmeisolation als reiner Stahl, modernes Aussehen",
        impact: {
          energy: "Reduktion: ~25%",
          cost: "+€6.000",
          saving: "€2.000-3.000/Jahr (Betriebskosten)"
        },
        action: () => ({ ...config, wall_material: "sandwich_panel" }),
        badge: "Effizient"
      });
    }

    // ─── BRANDSICHERHEIT ─────────────────────────────────────────────
    
    // 9. Brandschutz für Sicherheit
    if (!config.has_fire_protection && config.usage_type === "buero") {
      suggestions.push({
        id: "add_fire_protection",
        category: "Sicherheit",
        priority: "high",
        title: "Brandschutz-System",
        description: "Erfüllt Sicherheitsstandards, wichtig für Büros",
        impact: {
          energy: "Keine",
          cost: "+€4.000",
          saving: "Rechtliche Compliance"
        },
        action: () => ({ ...config, has_fire_protection: true }),
        badge: "Sicherheit"
      });
    }

    // ─── SMART COMBO SUGGESTIONS ─────────────────────────────────────
    
    // 10. "Nachhaltiges Paket" - kombinierte Verbesserung
    if (
      config.insulation !== "premium_pu_schaum" &&
      !config.has_solar &&
      costs.total > 60000
    ) {
      suggestions.push({
        id: "sustainability_bundle",
        category: "Bundle",
        priority: "medium",
        title: "🌱 Nachhaltiges Paket",
        description: "Kombiniert: Premium-Dämmung + Solaranlage + Dachbegrünung",
        impact: {
          energy: "Reduktion: ~60% Energie",
          cost: "+€25.000",
          saving: "€6.000-8.000/Jahr, CO₂-neutral in 10J"
        },
        action: () => ({
          ...config,
          insulation: "premium_pu_schaum",
          has_solar: true,
          roof_type: "begruenung"
        }),
        badge: "Bundle"
      });
    }

    // 11. "Budget-Optimiert" - kostengünstig
    if (costs.total > 50000) {
      suggestions.push({
        id: "budget_optimized",
        category: "Bundle",
        priority: "low",
        title: "💰 Budget-optimiert",
        description: "Reduziert Fenster, weniger Innenwände, Standard-Material",
        impact: {
          energy: "Leicht erhöht",
          cost: "-€8.000",
          saving: "€8.000 (Anschaffung)"
        },
        action: () => ({
          ...config,
          windows_count: Math.max(2, config.windows_count - 2),
          inner_walls_count: Math.max(1, config.inner_walls_count - 1)
        }),
        badge: "Budget"
      });
    }

    return suggestions;
  }, [config, costs, settings]);

  return optimizations;
}