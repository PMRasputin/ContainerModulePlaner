import { calculateCosts, DEFAULT_SETTINGS } from "./costCalculator";

const MATERIAL_LABELS = {
  sandwich_panel: "Sandwich-Paneel",
  holzverkleidung: "Holzverkleidung",
  gipskarton: "Gipskarton",
  standard_stahl: "Standard Stahl",
  premium_pu_schaum: "Premium PU-Schaum",
  oeko_hanf: "Öko Hanfdämmung",
  standard_mineralwolle: "Standard Mineralwolle",
  keine: "Keine Dämmung",
  epoxidharz: "Epoxidharz",
  fliesen: "Fliesen",
  vinyl: "Vinyl",
  standard_sperrholz: "Standard Sperrholz",
  satteldach: "Satteldach",
  begruenung: "Dachbegrünung",
  pultdach: "Pultdach",
  standard_flachdach: "Standard Flachdach",
};

/**
 * Returns an array of saving suggestions for the given config.
 * Each suggestion: { id, saving, title, description, apply }
 */
export function getOptimizations(config, settings = DEFAULT_SETTINGS) {
  const baseCost = calculateCosts(config, settings).total;
  const suggestions = [];

  const suggest = (id, title, description, newConfig) => {
    const newCost = calculateCosts(newConfig, settings).total;
    const saving = baseCost - newCost;
    if (saving > 0) {
      suggestions.push({ id, saving, title, description, apply: () => newConfig });
    }
  };

  // ── Wall material downgrades ──────────────────────────────────────────────
  if (config.wall_material === "holzverkleidung" && config.usage_type !== "wohnen") {
    suggest(
      "wall_sandwich",
      "Wand: Holz -> Sandwich-Paneel",
      "Sandwich-Paneele bieten ähnliche Dämmwirkung bei geringerem Preis. Für Lager/Büro voll ausreichend.",
      { ...config, wall_material: "sandwich_panel" }
    );
  }
  if (config.wall_material === "sandwich_panel" && ["lager", "technik"].includes(config.usage_type)) {
    suggest(
      "wall_stahl",
      "Wand: Sandwich -> Standard Stahl",
      "Für reine Lager- oder Technikmodule ist Standard-Stahl ohne Qualitätsverlust ausreichend.",
      { ...config, wall_material: "standard_stahl" }
    );
  }
  if (config.wall_material === "holzverkleidung" && config.usage_type === "lager") {
    suggest(
      "wall_stahl_lager",
      "Wand: Holz -> Standard Stahl",
      "Im Lagerbereich bietet Standard-Stahl dieselbe Funktionalität zu deutlich geringeren Kosten.",
      { ...config, wall_material: "standard_stahl" }
    );
  }

  // ── Insulation downgrades ─────────────────────────────────────────────────
  if (config.insulation === "oeko_hanf" && config.usage_type === "lager") {
    suggest(
      "insulation_lager",
      "Dämmung: Öko-Hanf -> Mineralwolle",
      "Für Lagerflächen ist Öko-Hanf überdimensioniert. Standard-Mineralwolle erfüllt die Anforderungen.",
      { ...config, insulation: "standard_mineralwolle" }
    );
  }
  if (config.insulation === "premium_pu_schaum" && ["lager", "technik"].includes(config.usage_type)) {
    suggest(
      "insulation_pu_down",
      "Dämmung: Premium PU -> Mineralwolle",
      "Premium PU-Schaum lohnt sich vor allem für Wohn- und Bürocontainer. Mineralwolle reicht hier aus.",
      { ...config, insulation: "standard_mineralwolle" }
    );
  }
  if (config.insulation === "oeko_hanf" && config.usage_type !== "wohnen") {
    suggest(
      "insulation_oeko_down",
      "Dämmung: Öko-Hanf -> Premium PU-Schaum",
      "Öko-Hanf ist die teuerste Option. Premium PU-Schaum bietet vergleichbare Werte bei niedrigeren Kosten.",
      { ...config, insulation: "premium_pu_schaum" }
    );
  }

  // ── Floor material downgrades ─────────────────────────────────────────────
  if (config.floor_material === "fliesen" && ["lager", "buero", "technik"].includes(config.usage_type)) {
    suggest(
      "floor_fliesen_down",
      "Boden: Fliesen -> Vinyl",
      "Vinyl ist pflegeleicht, robust und deutlich günstiger. Für Büro, Lager und Technik ideal.",
      { ...config, floor_material: "vinyl" }
    );
  }
  if (config.floor_material === "epoxidharz" && config.usage_type === "buero") {
    suggest(
      "floor_epoxy_down",
      "Boden: Epoxidharz -> Vinyl",
      "Epoxidharz ist für Büros überdimensioniert. Vinyl bietet ähnlichen Komfort bei deutlich niedrigeren Kosten.",
      { ...config, floor_material: "vinyl" }
    );
  }
  if (config.floor_material === "fliesen" && config.usage_type === "lager") {
    suggest(
      "floor_lager",
      "Boden: Fliesen -> Sperrholz",
      "Für reine Lagerflächen ist Standard-Sperrholz vollkommen ausreichend.",
      { ...config, floor_material: "standard_sperrholz" }
    );
  }

  // ── Roof type downgrades ──────────────────────────────────────────────────
  if (config.roof_type === "begruenung" && ["lager", "technik"].includes(config.usage_type)) {
    suggest(
      "roof_begruenung_down",
      "Dach: Begrünung -> Flachdach",
      "Dachbegrünung ist für Lager-/Technikmodule selten wirtschaftlich. Standard-Flachdach ist voll funktional.",
      { ...config, roof_type: "standard_flachdach" }
    );
  }
  if (config.roof_type === "satteldach" && config.usage_type === "lager") {
    suggest(
      "roof_sattel_down",
      "Dach: Satteldach -> Flachdach",
      "Für Lagercontainer ist ein Standard-Flachdach günstiger und technisch gleichwertig.",
      { ...config, roof_type: "standard_flachdach" }
    );
  }

  // ── Climate without insulation (efficiency tip) ───────────────────────────
  if (config.has_climate && config.insulation === "keine") {
    const withInsul = { ...config, insulation: "standard_mineralwolle" };
    const withInsulCost = calculateCosts(withInsul, settings).total;
    // Adding insulation is more expensive upfront but this is an efficiency hint
    suggestions.push({
      id: "climate_efficiency",
      saving: 0,
      isHint: true,
      title: "Tipp: Dämmung senkt Betriebskosten der Klimaanlage",
      description: "Ohne Dämmung verbraucht Ihre Klimaanlage deutlich mehr Energie. Standard-Mineralwolle amortisiert sich in ca. 1-2 Jahren durch niedrigere Betriebskosten.",
      apply: null,
    });
  }

  // ── Remove unused options ─────────────────────────────────────────────────
  if (config.has_solar && config.usage_type === "lager" && !config.has_climate && !config.has_plumbing) {
    suggest(
      "solar_lager",
      "Solar: Anlage weglassen",
      "Für einfache Lagercontainer ohne viele Verbraucher rechnet sich eine Solaranlage selten. Ggf. extern beziehen.",
      { ...config, has_solar: false }
    );
  }

  // Sort by saving descending, hints at the end
  return suggestions
    .filter((s) => s.saving > 50 || s.isHint)
    .sort((a, b) => (b.saving || 0) - (a.saving || 0));
}