import { addMonths, addYears, formatDistanceToNow, isPast, isWithinInterval, addDays } from "date-fns";
import { de } from "date-fns/locale";

/**
 * Returns a list of maintenance intervals for a given project.
 * Each item: { id, label, icon, intervalMonths, description, dueDate, status }
 */
export function generateMaintenanceSchedule(project) {
  if (!project?.created_date) return [];

  const created = new Date(project.created_date);
  const now = new Date();
  const intervals = [];

  const add = (id, label, icon, intervalMonths, description) => {
    const dueDate = addMonths(created, intervalMonths);
    const nextDueDate = isPast(dueDate)
      ? addMonths(dueDate, intervalMonths * Math.ceil((now - dueDate) / (intervalMonths * 30 * 24 * 3600 * 1000)))
      : dueDate;

    const soon = isWithinInterval(nextDueDate, { start: now, end: addDays(now, 30) });
    const overdue = isPast(nextDueDate);

    intervals.push({
      id,
      label,
      icon,
      intervalMonths,
      description,
      dueDate: nextDueDate,
      status: overdue ? "overdue" : soon ? "soon" : "ok",
      dueDateLabel: formatDistanceToNow(nextDueDate, { addSuffix: true, locale: de }),
    });
  };

  // Always: general inspection
  add("general", "Allgemeine Inspektion", "🔍", 12, "Jährliche Sichtprüfung von Struktur, Türen, Fenstern und Dichtungen.");

  // Electrics
  if (project.has_electrics) {
    add("electrics", "Elektrische Anlage", "⚡", 24, "Prüfung der Elektroinstallation durch zugelassenen Fachbetrieb (E-Check).");
  }

  // Climate
  if (project.has_climate) {
    add("climate_filter", "Klimaanlage: Filterwechsel", "❄️", 6, "Luftfilter reinigen/tauschen für effiziente Kühlung und saubere Luft.");
    add("climate_service", "Klimaanlage: Vollwartung", "🔧", 12, "Kältemittelprüfung, Leckagetest und Leistungsoptimierung durch Fachbetrieb.");
  }

  // Plumbing
  if (project.has_plumbing) {
    add("plumbing", "Sanitäranlage: Wartung", "🚿", 12, "Dichtheitsprüfung, Siebe reinigen, Warmwasseranlage und Ablaufkontrolle.");
  }

  // Fire protection
  if (project.has_fire_protection) {
    add("fire_extinguisher", "Brandschutz: Feuerlöscher", "🧯", 24, "Prüfung und ggf. Austausch der Feuerlöschgeräte durch zertifizierte Prüfstelle.");
    add("fire_system", "Brandschutz: Anlage", "🔥", 12, "Jährliche Überprüfung der Brandmeldeanlage und Sprinkler-/Löschsysteme.");
  }

  // Alarm
  if (project.has_alarm) {
    add("alarm", "Alarmanlage: Funktionstest", "🔔", 6, "Sensoren, Melder und Kommunikation testen, Batterien prüfen.");
  }

  // Solar
  if (project.has_solar) {
    add("solar_clean", "Solaranlage: Reinigung", "☀️", 6, "Module reinigen für optimalen Ertrag (Staub, Laub, Vogelkot).");
    add("solar_service", "Solaranlage: Ertragsprüfung", "📊", 12, "Wechselrichter, Verkabelung und Ertrag prüfen lassen.");
  }

  // Roof
  if (project.roof_type === "begruenung") {
    add("roof_green", "Dachbegrünung: Pflege", "🌿", 6, "Drainage kontrollieren, Unkraut entfernen, Substrat prüfen.");
  }
  if (project.roof_type === "satteldach" || project.roof_type === "pultdach") {
    add("roof_check", "Dach: Entwässerung", "🏠", 12, "Regenrinnen und Fallrohre reinigen, Abdichtung prüfen.");
  }

  // Sort: overdue first, then soon, then ok; within each group by dueDate ascending
  const order = { overdue: 0, soon: 1, ok: 2 };
  return intervals.sort((a, b) => order[a.status] - order[b.status] || a.dueDate - b.dueDate);
}

export function getMaintenanceSummary(schedule) {
  return {
    overdue: schedule.filter((s) => s.status === "overdue").length,
    soon: schedule.filter((s) => s.status === "soon").length,
    ok: schedule.filter((s) => s.status === "ok").length,
  };
}