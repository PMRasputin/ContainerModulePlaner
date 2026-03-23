/**
 * Berechnet Elektro-Kosten basierend auf Komponenten
 */

const COMPONENT_PRICES = {
  light: {
    led_ceiling: { material: 45, installation: 25 },
    led_wall: { material: 35, installation: 25 },
    led_strip: { material: 25, installation: 15 },
  },
  socket: {
    socket_single: { material: 15, installation: 20 },
    socket_double: { material: 25, installation: 20 },
    socket_usb: { material: 35, installation: 25 },
  },
  switch: {
    switch_light: { material: 12, installation: 20 },
    switch_dimmer: { material: 25, installation: 25 },
    switch_motion: { material: 45, installation: 30 },
  },
  panel: {
    panel_main: { material: 150, installation: 100 },
  },
};

export function calculateElectricalCosts(components) {
  if (!components || components.length === 0) {
    return {
      materialCost: 0,
      installationCost: 0,
      totalCost: 0,
      breakdown: [],
    };
  }

  const breakdown = components.map((comp) => {
    const prices = COMPONENT_PRICES[comp.component_type]?.[comp.subtype] || {
      material: 0,
      installation: 0,
    };

    const quantity = comp.quantity || 1;
    const materialCost = prices.material * quantity;
    const installationCost = prices.installation * quantity;
    const totalCost = materialCost + installationCost;

    return {
      component: comp,
      materialCost,
      installationCost,
      totalCost,
    };
  });

  const materialCost = breakdown.reduce((sum, item) => sum + item.materialCost, 0);
  const installationCost = breakdown.reduce((sum, item) => sum + item.installationCost, 0);
  const totalCost = materialCost + installationCost;

  return {
    materialCost,
    installationCost,
    totalCost,
    breakdown,
  };
}

export function getElectricalSummary(components) {
  const costs = calculateElectricalCosts(components);
  
  return {
    componentCount: components.length,
    lightCount: components.filter((c) => c.component_type === "light").length,
    socketCount: components.filter((c) => c.component_type === "socket").length,
    switchCount: components.filter((c) => c.component_type === "switch").length,
    panelCount: components.filter((c) => c.component_type === "panel").length,
    ...costs,
  };
}