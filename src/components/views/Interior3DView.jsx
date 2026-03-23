import React, { useEffect, useRef, useState, useCallback, useMemo } from "react";
import * as THREE from "three";
import { getModuleDef, getBoundingBox, GRID_UNIT } from "@/hooks/useModuleLayout";
import { getWindowType, getDoorType } from "@/components/configurator/windowDoorTypes";
import { addInteriorWallsToScene, clearInteriorWalls } from "@/components/interior/Interior3DWalls";

const H = 2.59;   // floor-to-ceiling height
const T = 0.10;   // wall thickness
const F = 0.08;   // floor slab thickness

const CAMERA_PRESETS = [
  { label: "Eckblick",   icon: "⬡", x: 4,  y: 1.5, z: 4  },
  { label: "Eingang",    icon: "↑", x: 0,  y: 1.5, z: 6  },
  { label: "Mitte",      icon: "⊙", x: 0,  y: 1.5, z: 0  },
  { label: "Vogelperspektive", icon: "↓", x: 0, y: 6,  z: 0.1 },
];

function makeMat(color, roughness = 0.85, metalness = 0, opacity = 1, transparent = false) {
  return new THREE.MeshStandardMaterial({ color: new THREE.Color(color), roughness, metalness, opacity, transparent });
}

function box(w, h, d, mat, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.receiveShadow = true;
  m.castShadow = true;
  return m;
}

function buildInteriorScene(scene, modules, elements, config) {
  // Clear old
  while (scene.children.length) {
    const o = scene.children[0];
    scene.remove(o);
    o.traverse(c => { if (c.geometry) c.geometry.dispose(); });
  }

  const floorMat   = makeMat("#c8b89a", 0.9);
  const wallMat    = makeMat("#dde3ec", 0.92);
  const ceilMat    = makeMat("#e8edf4", 0.88);
  const innerWallM = makeMat("#ccd3dc", 0.9);
  const columnMat  = makeMat("#94a3b8", 0.7, 0.3);
  const glassMat   = makeMat("#7dd3fc", 0.05, 0.1, 0.35, true);
  const frameMat   = makeMat("#94a3b8", 0.5, 0.4);
  const doorMat    = makeMat("#78350f", 0.75);
  const doorFrameM = makeMat("#475569", 0.5, 0.3);

  const bbox = getBoundingBox(modules);
  const bldCx = (bbox.maxX + bbox.minX) / 2;
  const bldCz = (bbox.maxY + bbox.minY) / 2;

  // Offset so building is centred at origin
  const offX = -bldCx;
  const offZ = -bldCz;

  // Validate & group elements by wall — STRICT wall binding
  const elByWall = {};
  const validElements = [];
  for (const el of (elements || [])) {
    // VALIDATION: element must have wall reference
    if (!el.wall) {
      console.warn("❌ Element ignored: no wall binding", el);
      continue;
    }
    // VALIDATION: pos must be numeric
    if (typeof el.pos !== "number" || el.pos < 0) {
      console.warn("❌ Element ignored: invalid position", el);
      continue;
    }
    if (!elByWall[el.wall]) elByWall[el.wall] = [];
    elByWall[el.wall].push(el);
    validElements.push(el);
  }
  // Ensure all walls exist
  ["bottom", "top", "left", "right"].forEach(w => { if (!elByWall[w]) elByWall[w] = []; });

  for (const m of modules) {
    const def = getModuleDef(m);
    const ml  = def.length;
    const mw  = def.width;
    const lv  = m.level ?? 0;
    const baseY = lv * H;

    // World centre of module
    const cx = offX + (m.gx * GRID_UNIT + ml / 2);
    const cz = offZ + (m.gy * GRID_UNIT + mw / 2);

    // ── Floor ──────────────────────────────────────────────────────
    scene.add(box(ml, F, mw, floorMat, cx, baseY + F / 2, cz));

    // ── Ceiling ────────────────────────────────────────────────────
    scene.add(box(ml, F, mw, ceilMat, cx, baseY + H - F / 2, cz));

    // ── Corner columns ─────────────────────────────────────────────
    const corners = [
      [cx - ml/2, cz - mw/2], [cx + ml/2, cz - mw/2],
      [cx - ml/2, cz + mw/2], [cx + ml/2, cz + mw/2],
    ];
    for (const [px, pz] of corners) {
      scene.add(box(T, H, T, columnMat, px, baseY + H / 2, pz));
    }

    // ── 4 perimeter walls with openings ───────────────────────────
    // Front wall (−Z face) = wallKey "bottom"
    buildWallWithOpenings(scene, ml, H, T, cx, baseY + H/2, cz - mw/2, "bottom",
      elByWall.bottom, cx - ml/2, 0, wallMat, glassMat, frameMat, doorMat, doorFrameM, ml);

    // Back wall (+Z face) = "top"
    buildWallWithOpenings(scene, ml, H, T, cx, baseY + H/2, cz + mw/2, "top",
      elByWall.top, cx - ml/2, 0, wallMat, glassMat, frameMat, doorMat, doorFrameM, ml);

    // Left wall (−X face) = "left"
    buildWallWithOpenings(scene, mw, H, T, cx - ml/2, baseY + H/2, cz, "left",
      elByWall.left, cz - mw/2, 90, wallMat, glassMat, frameMat, doorMat, doorFrameM, mw);

    // Right wall (+X face) = "right"
    buildWallWithOpenings(scene, mw, H, T, cx + ml/2, baseY + H/2, cz, "right",
      elByWall.right, cz - mw/2, 90, wallMat, glassMat, frameMat, doorMat, doorFrameM, mw);
  }

  // ── Lighting ────────────────────────────────────────────────────────────────
  scene.add(new THREE.AmbientLight(0xfff5f0, 0.7));

  const sun = new THREE.DirectionalLight(0xffeedd, 1.4);
  sun.position.set(8, 12, 8);
  sun.castShadow = true;
  scene.add(sun);

  const fill = new THREE.DirectionalLight(0xd0e8ff, 0.5);
  fill.position.set(-6, 4, -6);
  scene.add(fill);

  // Point lights — simulate ceiling lamps per module
  for (const m of modules) {
    const def = getModuleDef(m);
    const cx = offX + (m.gx * GRID_UNIT + def.length / 2);
    const cz = offZ + (m.gy * GRID_UNIT + def.width / 2);
    const lv = m.level ?? 0;
    const pl = new THREE.PointLight(0xfff8e7, 0.6, def.length * 2 + 2);
    pl.position.set(cx, lv * H + H * 0.9, cz);
    scene.add(pl);
  }
}

/**
 * Build a wall segment (either along X or Z) with cut-out openings.
 * Properly embeds doors/windows into walls as real openings.
 * Validates that all elements have correct wall binding.
 */
function buildWallWithOpenings(scene, wallLen, wallH, wallT, cx, cy, cz, wallKey, wallEls, startWorld, rotY, wallMat, glassMat, frameMat, doorMat, doorFrameM, span) {
  const isAlongX = rotY === 0; // front/back walls run along X axis
  
  // VALIDATION: Filter elements with invalid position
  const validWallEls = wallEls.filter(el => {
    if (typeof el.pos !== "number" || el.pos < 0 || el.pos > span) {
      console.warn(`⚠️ Element pos out of wall bounds [0, ${span}]:`, el);
      return false;
    }
    return true;
  });
  
  const sorted = [...validWallEls].sort((a, b) => a.pos - b.pos);

  if (sorted.length === 0) {
    // Solid wall
    const w = new THREE.Mesh(
      new THREE.BoxGeometry(isAlongX ? wallLen : wallT, wallH, isAlongX ? wallT : wallLen),
      wallMat
    );
    w.position.set(cx, cy, cz);
    w.castShadow = true;
    w.receiveShadow = true;
    scene.add(w);
    return;
  }

  // Cursor tracks position along wall (relative to wall centre)
  let cursor = -wallLen / 2;

  for (const el of sorted) {
    const def = el.kind === "window" ? getWindowType(el.type) : getDoorType(el.type);
    const elW = (el.width_mm ?? def?.width_mm ?? 875) / 1000;
    
    // Doors: floor to near-ceiling; Windows: configurable sill height
    const windowSillHeight = 1.0; // metres from floor
    const windowGlassHeight = 0.7;
    const doorGlassHeight = 2.1;
    
    const isWindow = el.kind === "window";
    const openingW = elW;
    const openingH = isWindow ? windowGlassHeight : doorGlassHeight;
    const openingFloorZ = isWindow ? windowSillHeight : 0; // doors start at floor

    // Position along wall: el.pos is distance from wall start
    const elLocalX = el.pos - span / 2;

    // Left solid panel before opening
    const gapLeft = elLocalX - openingW / 2 - cursor;
    if (gapLeft > 0.01) {
      addWallPanel(scene, gapLeft, wallH, wallT, cx, cy, cz, cursor + gapLeft / 2, 0, isAlongX, wallMat);
    }

    // Opening centre position in world coords
    const openX = cx + (isAlongX ? elLocalX : 0);
    const openZ = cz + (isAlongX ? 0 : elLocalX);
    const openingCY = cy - wallH / 2 + openingFloorZ + openingH / 2;

    // Wall panels around opening
    // Above opening
    const aboveH = wallH - (openingFloorZ + openingH);
    if (aboveH > 0.01) {
      addWallPanel(scene, openingW, aboveH, wallT,
        openX, cy - wallH / 2 + openingFloorZ + openingH + aboveH / 2, openZ,
        0, 0, isAlongX, wallMat);
    }

    // Below opening (only for windows - doors go to floor)
    if (isWindow && openingFloorZ > 0.01) {
      addWallPanel(scene, openingW, openingFloorZ, wallT,
        openX, cy - wallH / 2 + openingFloorZ / 2, openZ,
        0, 0, isAlongX, wallMat);
    }

    // Render door/window INSIDE the opening
    // Calculate depth offset: push element CENTER into wall so it sits flush
    const frameThickness = 0.04;
    let depthOffset = 0;
    if (wallKey === "bottom") depthOffset = wallT * 0.25;      // front wall: inward (+Z into module)
    else if (wallKey === "top") depthOffset = -wallT * 0.25;   // back wall: inward (−Z into module)
    else if (wallKey === "left") depthOffset = wallT * 0.25;   // left wall: inward (+X into module)
    else if (wallKey === "right") depthOffset = -wallT * 0.25; // right wall: inward (−X into module)

    if (isWindow) {
      // Window frame (flush with wall inner surface)
      const fr = new THREE.Mesh(
        new THREE.BoxGeometry(
          isAlongX ? openingW + frameThickness : wallT * 0.5,
          openingH + frameThickness,
          isAlongX ? wallT * 0.5 : openingW + frameThickness
        ),
        frameMat
      );
      fr.position.set(
        openX + (isAlongX ? 0 : depthOffset),
        openingCY,
        openZ + (isAlongX ? depthOffset : 0)
      );
      fr.castShadow = true;
      scene.add(fr);

      // Window glass (inside frame)
      const g = new THREE.Mesh(
        new THREE.BoxGeometry(
          isAlongX ? openingW - 0.08 : wallT * 0.25,
          openingH - 0.08,
          isAlongX ? wallT * 0.25 : openingW - 0.08
        ),
        glassMat
      );
      g.position.set(
        openX + (isAlongX ? 0 : depthOffset),
        openingCY,
        openZ + (isAlongX ? depthOffset : 0)
      );
      scene.add(g);
    } else {
      // Door frame (flush with wall inner surface)
      const df = new THREE.Mesh(
        new THREE.BoxGeometry(
          isAlongX ? openingW + frameThickness : wallT * 0.5,
          openingH,
          isAlongX ? wallT * 0.5 : openingW + frameThickness
        ),
        doorFrameM
      );
      df.position.set(
        openX + (isAlongX ? 0 : depthOffset),
        openingCY,
        openZ + (isAlongX ? depthOffset : 0)
      );
      df.castShadow = true;
      scene.add(df);

      // Door leaf (inside frame, flush with wall)
      const doorLeaf = new THREE.Mesh(
        new THREE.BoxGeometry(
          isAlongX ? openingW - 0.06 : wallT * 0.25,
          openingH - 0.04,
          isAlongX ? wallT * 0.25 : openingW - 0.06
        ),
        doorMat
      );
      doorLeaf.position.set(
        openX + (isAlongX ? 0 : depthOffset),
        openingCY,
        openZ + (isAlongX ? depthOffset : 0)
      );
      doorLeaf.castShadow = true;
      scene.add(doorLeaf);
    }

    cursor = elLocalX + openingW / 2;
  }

  // Trailing solid panel
  const remaining = wallLen / 2 - cursor;
  if (remaining > 0.01) {
    addWallPanel(scene, remaining, wallH, wallT, cx, cy, cz, cursor + remaining / 2, 0, isAlongX, wallMat);
  }
}

function addWallPanel(scene, pw, ph, pt, baseCx, baseCy, baseCz, relOffset, relOffsetZ, isAlongX, mat) {
  const panel = new THREE.Mesh(
    new THREE.BoxGeometry(isAlongX ? pw : pt, ph, isAlongX ? pt : pw),
    mat
  );
  // Position relative to wall centre
  panel.position.set(baseCx + (isAlongX ? relOffset : relOffsetZ), baseCy, baseCz + (isAlongX ? relOffsetZ : relOffset));
  panel.castShadow = true;
  panel.receiveShadow = true;
  scene.add(panel);
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function Interior3DView({ modules, elements, config, walls }) {
  const canvasRef = useRef(null);
  const sceneRef  = useRef(null);
  const rendRef   = useRef(null);
  const camRef    = useRef(null);
  const animRef   = useRef(null);
  const orbitRef  = useRef({ theta: -30, phi: 25, dragging: false, lastX: 0, lastY: 0 });
  const [activePreset, setActivePreset] = useState(0);
  const [showCeiling, setShowCeiling] = useState(false);

  // Init renderer once
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x1a1f2e, 1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    rendRef.current = renderer;

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x1a1f2e, 20, 60);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(65, 1, 0.05, 100);
    camera.position.set(4, 1.5, 4);
    camRef.current = camera;

    return () => { renderer.dispose(); cancelAnimationFrame(animRef.current); };
  }, []);

  // Rebuild scene on data change
  useEffect(() => {
    if (!sceneRef.current || !modules?.length) return;
    // Filter out any elements without valid wall binding before rendering
    const validElements = (elements || []).filter(el => {
      if (!el.wall || !["bottom", "top", "left", "right"].includes(el.wall)) {
        console.warn("❌ Rejecting element without wall binding:", el);
        return false;
      }
      if (typeof el.pos !== "number" || el.pos < 0) {
        console.warn("❌ Rejecting element with invalid position:", el);
        return false;
      }
      return true;
    });
    buildInteriorScene(sceneRef.current, modules, validElements, config);
    
    // Add interior walls
    clearInteriorWalls(sceneRef.current);
    if (walls && walls.length > 0) {
      addInteriorWallsToScene(sceneRef.current, walls, modules);
    }
  }, [modules, elements, config, walls]);

  // Ceiling visibility toggle
  useEffect(() => {
    if (!sceneRef.current) return;
    sceneRef.current.traverse(obj => {
      if (obj.isMesh) {
        const pos = obj.position;
        const isCeil = Math.abs(pos.y % H - (H - F / 2)) < 0.15;
        if (isCeil) obj.visible = showCeiling;
      }
    });
  }, [showCeiling]);

  const bbox = useMemo(() => getBoundingBox(modules || []), [modules]);
  const bldCx = (bbox.maxX + bbox.minX) / 2;
  const bldCz = (bbox.maxY + bbox.minY) / 2;
  const span  = Math.max(bbox.maxX - bbox.minX, bbox.maxY - bbox.minY, 4);

  // Render loop
  useEffect(() => {
    const renderer = rendRef.current, camera = camRef.current;
    if (!renderer || !camera) return;
    function loop() {
      animRef.current = requestAnimationFrame(loop);
      const canvas = canvasRef.current;
      if (!canvas) return;
      const W = canvas.clientWidth, Hc = canvas.clientHeight;
      if (renderer.domElement.width !== W || renderer.domElement.height !== Hc) {
        renderer.setSize(W, Hc, false);
        camera.aspect = W / Hc || 1;
        camera.updateProjectionMatrix();
      }
      const o = orbitRef.current;
      const r = span * 0.85 + 2;
      const phiRad   = THREE.MathUtils.degToRad(o.phi);
      const thetaRad = THREE.MathUtils.degToRad(o.theta);
      camera.position.set(
        r * Math.sin(thetaRad) * Math.cos(phiRad),
        r * Math.sin(phiRad) + 0.5,
        r * Math.cos(thetaRad) * Math.cos(phiRad),
      );
      camera.lookAt(0, H * 0.45, 0);
      if (sceneRef.current) renderer.render(sceneRef.current, camera);
    }
    loop();
    return () => cancelAnimationFrame(animRef.current);
  }, [span]);

  const onMouseDown = useCallback((e) => {
    orbitRef.current.dragging = true;
    orbitRef.current.lastX = e.clientX; orbitRef.current.lastY = e.clientY;
  }, []);
  const onMouseMove = useCallback((e) => {
    if (!orbitRef.current.dragging) return;
    orbitRef.current.theta -= (e.clientX - orbitRef.current.lastX) * 0.45;
    orbitRef.current.phi = Math.max(-10, Math.min(80, orbitRef.current.phi + (e.clientY - orbitRef.current.lastY) * 0.35));
    orbitRef.current.lastX = e.clientX; orbitRef.current.lastY = e.clientY;
  }, []);
  const onMouseUp = useCallback(() => { orbitRef.current.dragging = false; }, []);
  const onTouchStart = useCallback((e) => {
    if (e.touches.length !== 1) return;
    orbitRef.current.dragging = true;
    orbitRef.current.lastX = e.touches[0].clientX; orbitRef.current.lastY = e.touches[0].clientY;
  }, []);
  const onTouchMove = useCallback((e) => {
    if (!orbitRef.current.dragging || e.touches.length !== 1) return;
    orbitRef.current.theta -= (e.touches[0].clientX - orbitRef.current.lastX) * 0.45;
    orbitRef.current.phi = Math.max(-10, Math.min(80, orbitRef.current.phi + (e.touches[0].clientY - orbitRef.current.lastY) * 0.35));
    orbitRef.current.lastX = e.touches[0].clientX; orbitRef.current.lastY = e.touches[0].clientY;
  }, []);

  const applyPreset = useCallback((idx) => {
    setActivePreset(idx);
    const p = CAMERA_PRESETS[idx];
    const dx = p.x - 0, dz = p.z - 0;
    orbitRef.current.theta = THREE.MathUtils.radToDeg(Math.atan2(dx, dz));
    orbitRef.current.phi   = THREE.MathUtils.radToDeg(Math.asin(Math.min(p.y / (span * 0.85 + 2), 1)));
  }, [span]);

  const numLevels = useMemo(() => new Set((modules || []).map(m => m.level ?? 0)).size, [modules]);

  // Compute validation status
  const validElements = (elements || []).filter(el => 
    el.wall && ["bottom", "top", "left", "right"].includes(el.wall) && 
    typeof el.pos === "number" && el.pos >= 0
  );
  const invalidElements = (elements || []).length - validElements.length;

  return (
    <div className="space-y-2">
      {/* Validation warning */}
      {invalidElements > 0 && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2 text-[11px] text-red-400">
          ⚠️ {invalidElements} Element{invalidElements !== 1 ? "e" : ""} nicht korrekt an Wand befestigt — werden nicht gerendert
        </div>
      )}

      {/* Toolbar */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-1">
          {CAMERA_PRESETS.map((p, i) => (
            <button key={i} onClick={() => applyPreset(i)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-all ${
                activePreset === i
                  ? "bg-amber-400/15 text-amber-300 border-amber-500/40"
                  : "text-slate-400 border-slate-700/40 hover:text-slate-200 hover:border-slate-600"
              }`}>
              <span className="mr-1 opacity-70">{p.icon}</span>{p.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-slate-500">
            {(modules || []).length} Module · {numLevels} Ebene{numLevels !== 1 ? "n" : ""} · {validElements.length}/{(elements || []).length} Öffnungen
          </span>
          <button onClick={() => setShowCeiling(v => !v)}
            className={`text-[10px] px-2 py-0.5 rounded border transition-colors font-medium ${
              showCeiling ? "bg-slate-600/40 text-slate-200 border-slate-500" : "text-slate-500 border-slate-700 hover:text-slate-300"
            }`}>
            Decke {showCeiling ? "ein" : "aus"}
          </button>
        </div>
      </div>

      {/* Canvas */}
      <div className="relative rounded-xl overflow-hidden" style={{ height: 440 }}>
        <canvas ref={canvasRef} className="w-full h-full block"
          onMouseDown={onMouseDown} onMouseMove={onMouseMove}
          onMouseUp={onMouseUp} onMouseLeave={onMouseUp}
          onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onMouseUp}
          style={{ cursor: "grab", touchAction: "none" }} />

        {/* Legend */}
        <div className="absolute bottom-2 left-2 flex flex-col gap-1 pointer-events-none">
          {[
            { color: "#c8b89a", label: "Boden" },
            { color: "#dde3ec", label: "Wände" },
            { color: "#7dd3fc", label: "Fenster" },
            { color: "#78350f", label: "Türen" },
          ].map(item => (
            <div key={item.label} className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-sm border border-white/10" style={{ backgroundColor: item.color }} />
              <span className="text-[10px] text-slate-400">{item.label}</span>
            </div>
          ))}
        </div>

        <div className="absolute top-2 right-2 text-[9px] text-slate-600 pointer-events-none font-mono">
          Ziehen zum Drehen
        </div>
      </div>

      {/* Info strip */}
      <div className="flex flex-wrap gap-3 text-[10px] text-slate-500 px-1">
        <span><span className="text-slate-400">Grundfläche:</span> {((bbox.maxX - bbox.minX) * (bbox.maxY - bbox.minY)).toFixed(1)} m²</span>
        <span><span className="text-slate-400">Fenster:</span> {(elements || []).filter(e => e.kind === "window").length}</span>
        <span><span className="text-slate-400">Türen:</span> {(elements || []).filter(e => e.kind === "door").length}</span>
        <span><span className="text-slate-400">Raumhöhe:</span> {H} m</span>
        {numLevels > 1 && <span className="text-indigo-400">↑ {numLevels} Geschosse</span>}
      </div>
    </div>
  );
}