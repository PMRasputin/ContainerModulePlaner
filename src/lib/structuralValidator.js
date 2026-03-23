/**
 * Structural plausibility validator for real modules only
 * Works with actual module objects, ignores visual subdivisions
 */

/**
 * Get all REAL modules (not visual subdivisions)
 */
export function getRealModules(modules) {
  if (!Array.isArray(modules)) return [];
  
  // Filter to only actual module objects with required properties
  return modules.filter(m => {
    return m && 
           typeof m.id === 'string' &&
           typeof m.module_type === 'string' &&
           typeof m.position_x === 'number' &&
           typeof m.position_y === 'number' &&
           !m.isVisualSubdivision && // Exclude visual elements
           !m.isPanelLine &&         // Exclude panel lines
           !m.isVisualization;       // Exclude visualization helpers
  });
}

/**
 * Get module bounding box
 */
function getModuleBounds(module, moduleDefs) {
  const def = moduleDefs[module.module_type];
  if (!def) return null;
  
  const length = def.length || 3;
  const width = def.width || 2.44;
  const x = module.position_x || 0;
  const y = module.position_y || 0;
  
  return {
    minX: x,
    maxX: x + length,
    minY: y,
    maxY: y + width,
    centerX: x + length / 2,
    centerY: y + width / 2
  };
}

/**
 * Check if two modules overlap
 */
function checkOverlap(bounds1, bounds2, tolerance = 0.01) {
  return !(
    bounds1.maxX + tolerance < bounds2.minX ||
    bounds1.minX - tolerance > bounds2.maxX ||
    bounds1.maxY + tolerance < bounds2.minY ||
    bounds1.minY - tolerance > bounds2.maxY
  );
}

/**
 * Get modules directly below at previous level
 */
function getModulesBelow(module, allModules) {
  const level = module.level ?? 0;
  return allModules.filter(m => (m.level ?? 0) === level - 1);
}

/**
 * Get modules directly above at next level
 */
function getModulesAbove(module, allModules) {
  const level = module.level ?? 0;
  return allModules.filter(m => (m.level ?? 0) === level + 1);
}

/**
 * Check if module has adequate support below
 */
function validateSupport(module, moduleBounds, realModules, moduleDefs) {
  const level = module.level ?? 0;
  
  // Ground level (level 0) is always supported
  if (level === 0) {
    return { valid: true, reason: null };
  }
  
  // Must have support below
  const modulesBelow = getModulesBelow(module, realModules);
  if (modulesBelow.length === 0) {
    return { 
      valid: false, 
      reason: "Kein Modul als Unterstützung darunter"
    };
  }
  
  // Check if any module below overlaps with this module's footprint
  let hasSupportingOverlap = false;
  for (const below of modulesBelow) {
    const belowBounds = getModuleBounds(below, moduleDefs);
    if (belowBounds && checkOverlap(moduleBounds, belowBounds, 0.05)) {
      hasSupportingOverlap = true;
      break;
    }
  }
  
  if (!hasSupportingOverlap) {
    return {
      valid: false,
      reason: "Keine überlappende Unterstützung darunter"
    };
  }
  
  return { valid: true, reason: null };
}

/**
 * Check for overlap between real modules
 */
function validateOverlap(module, moduleBounds, realModules, moduleDefs) {
  const level = module.level ?? 0;
  const modsAtLevel = realModules.filter(m => (m.level ?? 0) === level);
  
  for (const other of modsAtLevel) {
    if (other.id === module.id) continue;
    
    const otherBounds = getModuleBounds(other, moduleDefs);
    if (otherBounds && checkOverlap(moduleBounds, otherBounds, 0.001)) {
      return {
        valid: false,
        reason: `Überlap mit Modul "${other.id}"`
      };
    }
  }
  
  return { valid: true, reason: null };
}

/**
 * Check overhang limits
 */
function validateOverhang(module, moduleBounds, realModules, moduleDefs, maxOverhang = 0.3) {
  const modulesBelow = getModulesBelow(module, realModules);
  if (modulesBelow.length === 0) return { valid: true, reason: null };
  
  let maxSupportX = -Infinity;
  let minSupportX = Infinity;
  let maxSupportY = -Infinity;
  let minSupportY = Infinity;
  
  for (const below of modulesBelow) {
    const belowBounds = getModuleBounds(below, moduleDefs);
    if (belowBounds) {
      maxSupportX = Math.max(maxSupportX, belowBounds.maxX);
      minSupportX = Math.min(minSupportX, belowBounds.minX);
      maxSupportY = Math.max(maxSupportY, belowBounds.maxY);
      minSupportY = Math.min(minSupportY, belowBounds.minY);
    }
  }
  
  const overhangLeft = minSupportX - moduleBounds.minX;
  const overhangRight = moduleBounds.maxX - maxSupportX;
  const overhangFront = minSupportY - moduleBounds.minY;
  const overhangBack = moduleBounds.maxY - maxSupportY;
  
  const maxOverhangOnLevel = Math.max(
    Math.max(overhangLeft, overhangRight),
    Math.max(overhangFront, overhangBack)
  );
  
  if (maxOverhangOnLevel > maxOverhang) {
    return {
      valid: false,
      reason: `Überhang zu groß: ${maxOverhangOnLevel.toFixed(2)}m (max ${maxOverhang}m)`
    };
  }
  
  return { valid: true, reason: null };
}

/**
 * Validate a single real module
 */
function validateModule(module, realModules, moduleDefs) {
  const bounds = getModuleBounds(module, moduleDefs);
  if (!bounds) {
    return {
      id: module.id,
      valid: false,
      issues: ["Modul-Definition nicht gefunden"]
    };
  }
  
  const issues = [];
  
  // Check support
  const supportCheck = validateSupport(module, bounds, realModules, moduleDefs);
  if (!supportCheck.valid) issues.push(supportCheck.reason);
  
  // Check overlap
  const overlapCheck = validateOverlap(module, bounds, realModules, moduleDefs);
  if (!overlapCheck.valid) issues.push(overlapCheck.reason);
  
  // Check overhang
  const overhangCheck = validateOverhang(module, bounds, realModules, moduleDefs);
  if (!overhangCheck.valid) issues.push(overhangCheck.reason);
  
  return {
    id: module.id,
    valid: issues.length === 0,
    issues
  };
}

/**
 * Validate all real modules
 */
export function validateStructure(modules, moduleDefs = {}) {
  const realModules = getRealModules(modules);
  
  if (realModules.length === 0) {
    return {
      valid: true,
      modules: [],
      summary: { total: 0, valid: 0, invalid: 0 }
    };
  }
  
  const validationResults = realModules.map(m => validateModule(m, realModules, moduleDefs));
  
  const validCount = validationResults.filter(r => r.valid).length;
  const invalidCount = validationResults.length - validCount;
  
  return {
    valid: invalidCount === 0,
    modules: validationResults,
    summary: {
      total: validationResults.length,
      valid: validCount,
      invalid: invalidCount
    }
  };
}

/**
 * Get validation status for a specific module
 */
export function getModuleStatus(moduleId, modules, moduleDefs) {
  const realModules = getRealModules(modules);
  const module = realModules.find(m => m.id === moduleId);
  
  if (!module) return { valid: true, issues: [], status: "unknown" };
  
  const result = validateModule(module, realModules, moduleDefs);
  
  return {
    valid: result.valid,
    issues: result.issues,
    status: result.valid ? "ok" : "error"
  };
}

/**
 * Filter modules to show only with errors
 */
export function getInvalidModules(modules, moduleDefs) {
  const validation = validateStructure(modules, moduleDefs);
  return validation.modules
    .filter(r => !r.valid)
    .map(r => r.id);
}