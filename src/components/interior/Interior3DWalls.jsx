import * as THREE from "three";

/**
 * Add interior walls to 3D scene
 * Walls are rendered as extruded boxes with correct thickness and height
 */
export function addInteriorWallsToScene(scene, walls, modules) {
  if (!walls || !walls.length) return;

  // Get building bounds
  const getBounds = () => {
    if (!modules || !modules.length) return { minX: 0, minY: 0 };
    let minX = Infinity, minY = Infinity;
    modules.forEach((m) => {
      minX = Math.min(minX, m.gx * 3 || 0);
      minY = Math.min(minY, m.gy * 2.44 || 0);
    });
    return { minX, minY };
  };

  const bounds = getBounds();
  const H = 2.59; // Floor to ceiling height
  const baseY = H / 2; // Middle of wall height

  walls.forEach((wall) => {
    if (!wall.is_active) return;

    const thicknessM = (wall.thickness_mm || 100) / 1000; // Convert mm to m
    const wallHeight = wall.height || 2.5;
    const length = wall.length || 0.5;

    // Wall direction
    const dx = wall.end_x - wall.start_x;
    const dy = wall.end_y - wall.start_y;
    const wallLen = Math.sqrt(dx * dx + dy * dy) || 0.5;

    // Center point
    const centerX = (wall.start_x + wall.end_x) / 2 - bounds.minX;
    const centerZ = (wall.start_y + wall.end_y) / 2 - bounds.minY;

    // Material based on wall type
    const materialColor = getMaterialColor(wall.material);
    const material = new THREE.MeshStandardMaterial({
      color: new THREE.Color(materialColor),
      roughness: 0.85,
      metalness: 0,
    });

    // Box geometry: (width, height, depth)
    const geometry = new THREE.BoxGeometry(wallLen, wallHeight, thicknessM);
    const mesh = new THREE.Mesh(geometry, material);

    // Position
    mesh.position.set(centerX, baseY, centerZ);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    // Rotation based on wall angle
    const angle = Math.atan2(dy, dx);
    mesh.rotation.y = angle;

    // Add metadata for later reference
    mesh.userData = {
      type: "interior_wall",
      wallId: wall.id,
      material: wall.material,
    };

    scene.add(mesh);
  });
}

function getMaterialColor(materialType) {
  const colors = {
    gypsum_single: "#e5e7eb",     // Light gray
    gypsum_double: "#d1d5db",     // Slightly darker gray
    osb_gypsum: "#a8956a",         // Brownish
    chipboard_10: "#d4a574",       // Tan
    chipboard_12: "#c99968",       // Medium tan
    chipboard_16: "#b8895c",       // Darker tan
    chipboard_18: "#a67c52",       // Dark tan
  };
  return colors[materialType] || "#d1d5db";
}

/**
 * Remove all interior walls from scene
 */
export function clearInteriorWalls(scene) {
  const wallsToRemove = scene.children.filter((obj) => obj.userData?.type === "interior_wall");
  wallsToRemove.forEach((wall) => {
    scene.remove(wall);
    if (wall.geometry) wall.geometry.dispose();
    if (wall.material) wall.material.dispose();
  });
}

/**
 * Calculate total wall cost and area
 */
export function calculateWallCosts(walls) {
  let totalArea = 0;
  let totalCost = 0;

  walls.forEach((wall) => {
    if (!wall.is_active) return;
    const area = (wall.length || 0) * (wall.height || 2.5);
    const cost = wall.total_cost || 0;
    totalArea += area;
    totalCost += cost;
  });

  return { totalArea, totalCost };
}